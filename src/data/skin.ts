export type SkinFace = 'front' | 'back' | 'left' | 'right' | 'top' | 'bottom';

export type SkinPart = 'head' | 'body' | 'armR' | 'armL' | 'legR' | 'legL';

export type SkinModelId = 'classic' | 'slim';

/** Top-left pixel of each face in the standard 64 × 64 skin texture. */
export const SKIN_FACES: Record<SkinPart, Record<SkinFace, [number, number]>> = {
  head: {
    front: [8, 8],
    back: [24, 8],
    right: [16, 8],
    left: [0, 8],
    top: [8, 0],
    bottom: [16, 0],
  },
  body: {
    front: [20, 20],
    back: [32, 20],
    right: [28, 20],
    left: [16, 20],
    top: [20, 16],
    bottom: [28, 16],
  },
  armR: {
    front: [44, 20],
    back: [52, 20],
    right: [48, 20],
    left: [40, 20],
    top: [44, 16],
    bottom: [48, 16],
  },
  armL: {
    front: [36, 52],
    back: [44, 52],
    right: [40, 52],
    left: [32, 52],
    top: [36, 48],
    bottom: [40, 48],
  },
  legR: {
    front: [4, 20],
    back: [12, 20],
    right: [8, 20],
    left: [0, 20],
    top: [4, 16],
    bottom: [8, 16],
  },
  legL: {
    front: [20, 52],
    back: [28, 52],
    right: [24, 52],
    left: [16, 52],
    top: [20, 48],
    bottom: [24, 48],
  },
};

/**
 * Slim (Alex) arms are 3 px wide, so the faces after the front shift one
 * pixel left. The side faces stay 4 px deep. Head, body and legs do not move.
 */
export const SLIM_SKIN_FACES: Record<SkinPart, Record<SkinFace, [number, number]>> = {
  ...SKIN_FACES,
  armR: {
    front: [44, 20],
    back: [51, 20],
    right: [47, 20],
    left: [40, 20],
    top: [44, 16],
    bottom: [47, 16],
  },
  armL: {
    front: [36, 52],
    back: [43, 52],
    right: [39, 52],
    left: [32, 52],
    top: [36, 48],
    bottom: [39, 48],
  },
};

/** Default Steve skin, embedded so the preview also works offline. */
export const DEFAULT_SKIN =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAEAAAABACAYAAACqaXHeAAAEc0lEQVR42u1aPWsVQRR9oIIEBBUEEbRKJGijxBAMmKcphMROSZEmCDZBOwvFNEFskkoLrdLGxiaFhU1+Qv7Tmru+s5w9e2fnfSa7zxk4zO7s3X3vnLn3zuzOdDqRcv/OlcywMHst42Ocf371uBadthcQ7t67kfGxCvDhxUIJUyUAE9b622a3Qh6wa1PjAez6fP5fCMCxr6FgJEMhMBUCcI+zNxh5A4hq8rO2r1sr0yGA5gCGkTTCoXpqcgD3PHsEyK7NXS0B7a2JcSY5e/NyZcyHywMsAt+jIaNzCLazulFZHn/QACJ8zOS1xn2hiROSJz/f2hoX495k5+DNWvb701b258u7vP71fjNvezR3PfPux7nmDRYZbY3wAHVf7kkjaoSNOMgDds0jFQoJLzQaN9HB7M7IGQkjauXlk/2CtB1bsXOzsTa7x3sWh4cK1AgBtIdAiIEef/v0QQ72AAZIeUmVPYLPz10A/BGr0fMYw7+/XikmNDa0fVxdzLF6e6ZkgyEPnsDPVAH0/NwFwKyNyasIVhtpEwE1SEMgvhfP45nh3VszJTT2bXH54X7GWFpayjE/P58j+oCTkyI8WFhrs2v6fEX0+UdHWYHDw1KI5r8xbgFAHEL0IwCTZxEmIQDno7G8fI3DAyYtwMzxcUWARnnAREPglLQXAkN7wLPFg8xgP2718+WfBdCGGuDrF3/8KIF7hodR/PGQvaHUzkSJcAG07e6Woff0IwDU70cAvm6wP3tpby9HQahHFG6p7Z59iaS2hchDgO3tf4AAbNevAB5B9Q5PACNyYWcnhx0XP9yrtU3tVQQVq0KIBMmvewLwPZMQgI9BBogRUnuN6dL9dk1dXAHyLAJjUAE0JFQETVpKqNTjIgD3vidAJfZ7SQ5AQuXaA98zlAfosQrC5+rShQCU9FiAuhDwvEffPrnm7K/vLX0Pi7EY7ycHMNSFuVfV1rPXez1SLIQnQGn06XcYHFYAzeq5B6hLyzDH9q4AZO8JoG+jHBIDe4C6tybAurxgACEmB+KeN3h23lAHG8/tQ6/jQwmwvr6eGWIzNNgpdGKjYmiSq0yEhDSTN6jbx0QYWACb3na73RKpjY2NClGzUVs7Do0Q7DkQAsTUhsOHbcwTQwJovGsOGEgAwAgpQRD37Oy4bqrMIwl6NJRTWCxu14wfSoA6/MGmk0oqqaSSSiqptLbYB9AQKl+KerPOkk0qqaSSSiqppJLKWZWRF1dlBUi/ArVOgIGX10UAXl0ey/J3WzwAU92xr/+3ygNOj9kDGhkCof0F3rqit/gaXN8PLYcPuv5/1gJ4JEP7DwzB5e06EQZZ/z9rAfA9P7TEHhPA3R3ChFWQNniACsB20fX9GCLfA6LfE8YhwCj7C0Lr+6EFD10LbIQHhBZOQ7tM2F5XeOr2AnhoZQgw6tb4Y/sCGilAKAmG9hd4rl63H6BxHuCtBnvzgVCYeDFe1/ONE2DU/QUx8rE8cO4CjLq/ILa+H8sHjRBglP0FoSFPk11of8Co//8veys80xX2vS8AAAAASUVORK5CYII=';
