
import { useEffect, useRef } from "react";
import * as PIXI from "pixi.js";
import Matter from "matter-js";

const GRID_WIDTH = 24;
const GRID_HEIGHT = 16;
const CELL_SIZE = 32;

const START = { x: 1, y: 1 };
const GOAL = { x: 22, y: 14 };

const STEP_DURATION = 180;

const COLORS = {
    grid: 0x263449,
    obstacle: 0x64748b,
    start: 0x16a34a,
    goal: 0xef4444,
    drone1: 0x38bdf8,
    drone2: 0xf59e0b,
    path1: 0x38bdf8,
    path2: 0xf59e0b,
    visited1: 0x0284c7,
    visited2: 0xd97706
};

export default function DroneEnvironment({
    obstacles,
    onToggleObstacle,
    results,
    isPlaying,
    speed,
    animationKey,
    onAnimationComplete,
    onCollision,
    collisionTestTarget
}) {

    const containerRef = useRef(null);
    const appRef = useRef(null);

    const droneOneRef = useRef(null);
    const droneTwoRef = useRef(null);

    const pathsRef = useRef({
        drone1: [],
        drone2: []
    });

    const progressRef = useRef({
        drone1: 0,
        drone2: 0,
        elapsed: 0
    });

    const physicsRef = useRef(null);
    const collisionReportedRef = useRef(false);

    const renderDataRef = useRef({
        obstacles,
        results,
        collisionTestTarget,
    });

    renderDataRef.current = {
        obstacles,
        results,
        collisionTestTarget,
    };

    const isPlayingRef = useRef(isPlaying);
    const speedRef = useRef(speed);

    const callbacksRef = useRef({
        onToggleObstacle,
        onAnimationComplete
    });

    isPlayingRef.current = isPlaying;
    speedRef.current = speed;

    callbacksRef.current = {
        onToggleObstacle,
        onAnimationComplete,
        onCollision
    };

    useEffect(() => {
        const engine = Matter.Engine.create({
            gravity: {
                x: 0,
                y: 0,
            },
        });

        const drone1Body = Matter.Bodies.circle(
            START.x * CELL_SIZE + CELL_SIZE / 2,
            START.y * CELL_SIZE + CELL_SIZE / 2,
            10,
            {
                label: "Drone 01",
                isSensor: true,
            }
        );

        const drone2Body = Matter.Bodies.circle(
            START.x * CELL_SIZE + CELL_SIZE / 2,
            START.y * CELL_SIZE + CELL_SIZE / 2,
            10,
            {
                label: "Drone 02",
                isSensor: true,
            }
        );

        Matter.Composite.add(engine.world, [
            drone1Body,
            drone2Body,
        ]);

        physicsRef.current = {
            engine,
            drone1Body,
            drone2Body,
            obstacleBodies: [],
        };

        return () => {
            Matter.Engine.clear(engine);
            Matter.Composite.clear(engine.world, false);
            physicsRef.current = null;
        };
    }, []);

    useEffect(() => {
        const physics = physicsRef.current;

        if (!physics) return;

        // Hapus obstacle sebelumnya.
        physics.obstacleBodies.forEach(({ body }) => {
            Matter.Composite.remove(
                physics.engine.world,
                body
            );
        });

        // Buat obstacle baru berdasarkan grid.
        const obstacleBodies = obstacles.map(({ x, y }) => {
            const body = Matter.Bodies.rectangle(
                x * CELL_SIZE + CELL_SIZE / 2,
                y * CELL_SIZE + CELL_SIZE / 2,
                CELL_SIZE,
                CELL_SIZE,
                {
                    isStatic: true,
                    isSensor: true,
                    label: `Obstacle (${x}, ${y})`,
                }
            );

            return {
                body,
                x,
                y,
            };
        });

        physics.obstacleBodies = obstacleBodies;

        Matter.Composite.add(
            physics.engine.world,
            obstacleBodies.map(({ body }) => body)
        );
    }, [obstacles]);

    function drawPath(graphics, path, color) {
        if (!path || path.length === 0) return;

        graphics.moveTo(
            (path[0][0] + 0.5) * CELL_SIZE,
            (path[0][1] + 0.5) * CELL_SIZE
        );

        for (let i = 1; i < path.length; i++) {
            graphics.lineTo(
                (path[i][0] + 0.5) * CELL_SIZE,
                (path[i][1] + 0.5) * CELL_SIZE
            );
        }

        graphics.stroke({
            color,
            width: 5,
            alpha: 0.9
        });
    }

    function drawVisitedNodes(graphics, visited, color) {
        if (!visited) return;

        visited.forEach(([x, y]) => {
            graphics
                .roundRect(
                    x * CELL_SIZE + 7,
                    y * CELL_SIZE + 7,
                    CELL_SIZE - 14,
                    CELL_SIZE - 14,
                    5
                )
                .fill({
                    color,
                    alpha: 0.25
                });
        });
    }


    function updateDronePosition(drone, path, progress, offset) {
        if (!drone || !path || path.length === 0) return;

        const maxIndex = path.length - 1;

        const currentIndex = Math.min(
            Math.floor(progress),
            maxIndex
        );

        const nextIndex = Math.min(
            currentIndex + 1,
            maxIndex
        );

        const fraction = progress >= maxIndex
            ? 0
            : progress - currentIndex;

        const current = path[currentIndex];
        const next = path[nextIndex];

        const x = current[0] + (next[0] - current[0]) * fraction;
        const y = current[1] + (next[1] - current[1]) * fraction;

        drone.position.set(
            (x + 0.5) * CELL_SIZE + offset,
            (y + 0.5) * CELL_SIZE
        );
    }

    function createCollisionTestPath(target) {
        const path = [];

        let currentX = START.x;
        let currentY = START.y;

        path.push([currentX, currentY]);

        while (currentX !== target.x) {
            currentX += currentX < target.x ? 1 : -1;
            path.push([currentX, currentY]);
        }

        while (currentY !== target.y) {
            currentY += currentY < target.y ? 1 : -1;
            path.push([currentX, currentY]);
        }

        return path;
    }

    function drawEnvironment() {
        collisionReportedRef.current = false;

        const app = appRef.current;
        if (!app) return;

        const {
            obstacles: currentObstacles,
            results: currentResults,
            collisionTestTarget,
        } = renderDataRef.current;

        app.stage.removeChildren();

        const { drone1, drone2 } = currentResults || {};

        if (collisionTestTarget) {
            pathsRef.current = {
                drone1: createCollisionTestPath(collisionTestTarget),
                drone2: [],
            };
        } else {
            pathsRef.current = {
                drone1: drone1?.found ? drone1.path : [],
                drone2: drone2?.found ? drone2.path : [],
            };
        }

        progressRef.current = {
            drone1: 0,
            drone2: 0,
            elapsed: 0
        };

        // Grid
        const grid = new PIXI.Graphics();

        for (let x = 0; x <= GRID_WIDTH; x++) {
            grid.moveTo(x * CELL_SIZE, 0);
            grid.lineTo(
                x * CELL_SIZE,
                GRID_HEIGHT * CELL_SIZE
            );
        }

        for (let y = 0; y <= GRID_HEIGHT; y++) {
            grid.moveTo(0, y * CELL_SIZE);
            grid.lineTo(
                GRID_WIDTH * CELL_SIZE,
                y * CELL_SIZE
            );
        }

        grid.stroke({
            color: COLORS.grid,
            width: 1
        });

        app.stage.addChild(grid);

        // Visited nodes
        if (currentResults) {
            const visitedDrone1 = new PIXI.Graphics();
            const visitedDrone2 = new PIXI.Graphics();

            drawVisitedNodes(
                visitedDrone1,
                drone1?.visited,
                COLORS.visited1
            );

            drawVisitedNodes(
                visitedDrone2,
                drone2?.visited,
                COLORS.visited2
            );

            app.stage.addChild(visitedDrone1);
            app.stage.addChild(visitedDrone2);
        }

        // Paths
        if (currentResults) {
            const pathDrone1 = new PIXI.Graphics();
            const pathDrone2 = new PIXI.Graphics();

            drawPath(
                pathDrone1,
                pathsRef.current.drone1,
                COLORS.path1
            );

            drawPath(
                pathDrone2,
                pathsRef.current.drone2,
                COLORS.path2
            );

            app.stage.addChild(pathDrone1);
            app.stage.addChild(pathDrone2);
        }

        // Obstacles
        currentObstacles.forEach(({ x, y }) => {
            const obstacle = new PIXI.Graphics()
                .roundRect(
                    x * CELL_SIZE + 3,
                    y * CELL_SIZE + 3,
                    CELL_SIZE - 6,
                    CELL_SIZE - 6,
                    5
                )
                .fill(COLORS.obstacle);

            app.stage.addChild(obstacle);
        });

        // Start
        const start = new PIXI.Graphics()
            .circle(
                (START.x + 0.5) * CELL_SIZE,
                (START.y + 0.5) * CELL_SIZE,
                13
            )
            .fill(COLORS.start);

        app.stage.addChild(start);

        // Goal
        const goal = new PIXI.Graphics()
            .circle(
                (GOAL.x + 0.5) * CELL_SIZE,
                (GOAL.y + 0.5) * CELL_SIZE,
                12
            )
            .fill(COLORS.goal);

        app.stage.addChild(goal);

        // Drone 1
        const droneOne = new PIXI.Graphics()
            .circle(0, 0, 7)
            .fill(COLORS.drone1);

        droneOne.position.set(
            (START.x + 0.5) * CELL_SIZE - 5,
            (START.y + 0.5) * CELL_SIZE
        );

        app.stage.addChild(droneOne);
        droneOneRef.current = droneOne;

        // Drone 2
        const droneTwo = new PIXI.Graphics()
            .circle(0, 0, 7)
            .fill(COLORS.drone2);

        droneTwo.position.set(
            (START.x + 0.5) * CELL_SIZE + 5,
            (START.y + 0.5) * CELL_SIZE
        );

        app.stage.addChild(droneTwo);
        droneTwoRef.current = droneTwo;
    }

    useEffect(() => {
        let cancelled = false;

        async function initialize() {
            const app = new PIXI.Application();

            await app.init({
                width: GRID_WIDTH * CELL_SIZE,
                height: GRID_HEIGHT * CELL_SIZE,
                background: "#0b1120",
                antialias: true,
                resolution: 1,
                autoDensity: true
            });

            if (cancelled) {
                app.destroy({ removeView: true });
                return;
            }

            appRef.current = app;
            containerRef.current.appendChild(app.canvas);

            app.stage.eventMode = "static";

            app.stage.hitArea = new PIXI.Rectangle(
                0,
                0,
                GRID_WIDTH * CELL_SIZE,
                GRID_HEIGHT * CELL_SIZE
            );

            app.stage.on("pointerdown", (event) => {
                if (isPlayingRef.current) return;

                const { x, y } = event.global;

                const gridX = Math.floor(x / CELL_SIZE);
                const gridY = Math.floor(y / CELL_SIZE);

                if (
                    gridX < 0 ||
                    gridY < 0 ||
                    gridX >= GRID_WIDTH ||
                    gridY >= GRID_HEIGHT
                ) {
                    return;
                }

                if (
                    (gridX === START.x && gridY === START.y) ||
                    (gridX === GOAL.x && gridY === GOAL.y)
                ) {
                    return;
                }

                callbacksRef.current.onToggleObstacle(
                    gridX,
                    gridY
                );
            });

            app.ticker.add((ticker) => {
                if (!isPlayingRef.current) return;

                const paths = pathsRef.current;

                if (
                    paths.drone1.length === 0 &&
                    paths.drone2.length === 0
                ) {
                    return;
                }

                progressRef.current.elapsed +=
                    ticker.deltaMS * speedRef.current;

                const progress = Math.min(
                    progressRef.current.elapsed / STEP_DURATION,
                    Infinity
                );

                const drone1Max = Math.max(
                    paths.drone1.length - 1,
                    0
                );

                const drone2Max = Math.max(
                    paths.drone2.length - 1,
                    0
                );

                progressRef.current.drone1 = Math.min(
                    progress,
                    drone1Max
                );

                progressRef.current.drone2 = Math.min(
                    progress,
                    drone2Max
                );

                updateDronePosition(
                    droneOneRef.current,
                    paths.drone1,
                    progressRef.current.drone1,
                    -5
                );

                updateDronePosition(
                    droneTwoRef.current,
                    paths.drone2,
                    progressRef.current.drone2,
                    5
                );

                // Check collision between drones and obstacles.
                const physics = physicsRef.current;

                if (physics && droneOneRef.current && droneTwoRef.current) {
                    Matter.Body.setPosition(physics.drone1Body, {
                        x: droneOneRef.current.x,
                        y: droneOneRef.current.y,
                    });

                    Matter.Body.setPosition(physics.drone2Body, {
                        x: droneTwoRef.current.x,
                        y: droneTwoRef.current.y,
                    });
                }

                if (physics && !collisionReportedRef.current) {
                    const drones = [
                        {
                            name: "Drone 01",
                            body: physics.drone1Body,
                        },
                        {
                            name: "Drone 02",
                            body: physics.drone2Body,
                        },
                    ];

                    for (const drone of drones) {
                        for (const obstacle of physics.obstacleBodies) {
                            const collision = Matter.Collision.collides(
                                drone.body,
                                obstacle.body
                            );

                            if (collision) {
                                collisionReportedRef.current = true;
                                isPlayingRef.current = false;

                                callbacksRef.current.onCollision?.({
                                    drone: drone.name,
                                    obstacle: {
                                        x: obstacle.x,
                                        y: obstacle.y,
                                    },
                                });

                                return;
                            }
                        }
                    }
                }

                const drone1Finished =
                    progressRef.current.drone1 >= drone1Max;

                const drone2Finished =
                    progressRef.current.drone2 >= drone2Max;

                if (drone1Finished && drone2Finished) {
                    isPlayingRef.current = false;

                    callbacksRef.current.onAnimationComplete?.();
                }
            });

            drawEnvironment();
        }

        initialize();

        return () => {
            cancelled = true;

            if (appRef.current) {
                appRef.current.destroy(
                    { removeView: true },
                    { children: true }
                );

                appRef.current = null;
                droneOneRef.current = null;
                droneTwoRef.current = null;
            }
        };
    }, []);

    useEffect(() => {
        drawEnvironment();
    }, [obstacles, results, animationKey]);

    return (
        <div
            ref={containerRef}
            className="flex w-full justify-center overflow-auto"
        />
    );
}
