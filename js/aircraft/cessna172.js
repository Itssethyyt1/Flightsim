// Cessna 172S Skyhawk SP at maximum take-off weight (2,550 lb).
// Published figures: wing area 174 sq ft, span 36 ft 1 in, 180 hp at 2,700 rpm.
// Aerodynamic derivatives are typical C172 values, tuned to the handbook performance
// (see tests/performance.test.mjs).
import { DEG } from '../physics/mathUtils.js';

export const cessna172 = {
  name: 'Cessna 172S Skyhawk',
  mass: 1156.7,                  // kg
  inertia: [1285, 1825, 2667],   // roll, pitch, yaw (kg m^2)
  geometry: { S: 16.17, b: 11.0, c: 1.49, groundClearance: 1.24 },

  landingGear: {
    // Approximate three-wheel layout, metres from the aircraft reference point.
    rollingResistance: 0.025,
    brakingFriction: 0.75,
    steeringMoment: 1800, // N m at low taxi speeds
    maxTouchdownSinkRate: 3.2, // m/s
    maxLandingSpeed: 40, // m/s
    maxTouchdownBank: 15 * DEG,
    legs: [
      { id: 'nose', position: [1.4, 0, 0.92], wheelRadius: 0.32, maxCompression: 0.18, spring: 80000, damping: 12000, maxNormalForce: 18000, friction: 0.65 },
      { id: 'left-main', position: [-0.8, -1.1, 0.9], wheelRadius: 0.34, maxCompression: 0.2, spring: 90000, damping: 14000, maxNormalForce: 26000, friction: 0.7 },
      { id: 'right-main', position: [-0.8, 1.1, 0.9], wheelRadius: 0.34, maxCompression: 0.2, spring: 90000, damping: 14000, maxNormalForce: 26000, friction: 0.7 },
    ],
  },

  aero: {
    CL0: 0.31, CLalpha: 5.1, CLmax: 1.58, CLmin: -1.0,
    CD0: 0.033, K: 0.0567, CDbeta: 0.17, CDidle: 0.012,
    CLq: 3.9, CLElevator: 0.14,
    Cm0: 0.07, Cmalpha: -1.8, Cmq: -15, CmElevUp: 0.55, CmElevDown: 0.45,
    CYbeta: -0.31, CYrudder: 0.05,
    Clbeta: -0.089, Clp: -0.47, ClpStalled: 0.06, Clr: 0.096,
    ClAileron: 0.064, ClRudder: 0.003, stallWingDrop: 0.008,
    Cnbeta: 0.065, Cnp: -0.03, Cnr: -0.1, CnAileron: -0.006, CnRudder: 0.025,
    stallWarningMargin: 5 * DEG,
  },

  flaps: {
    angles: [0, 10, 20, 30],
    dCL:    [0, 0.20, 0.34, 0.43],
    dCLmax: [0, 0.15, 0.26, 0.32],
    dCD:    [0, 0.008, 0.022, 0.045],
    dCm:    [0, -0.004, -0.010, -0.018],
    degreesPerSecond: 5,
  },

  engine: {
    maxPower: 134200,            // W (180 hp)
    ratedRps: 45,                // 2,700 rpm
    propDiameter: 1.93,          // m
    inertia: 1.6,                // kg m^2
    idleThrottle: 0.07,
    frictionTorque: 40,          // N m
    CT: [0.095, 0.0030, -0.0905],
    CP: [0.059, 0.01005, -0.0383],
  },

  // Swap in a downloaded model here (see models/README.md).
  model: {
    url: 'models/c172-standin.glb',
    scale: 1,
    headingOffsetDeg: 0,         // rotate if the model faces the wrong way
    offset: [0, 0, 0],           // metres forward, left, up
    propellerNode: 'propeller',
    credit: '',                  // e.g. 'Cessna model by AUTHOR (CC BY 4.0)'
  },

  chaseCamera: { distance: 22, height: 5 },
};
