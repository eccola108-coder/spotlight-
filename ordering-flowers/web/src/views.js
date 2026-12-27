// Views of the lesson: web/views.json, shared with the Blender scripts (Blender coordinates and camera shift).
import json from '../views.json';
import { viewFromBlender } from './camera.js';

export const VIEWS = Object.fromEntries(Object.entries(json).filter(([, v]) => v.target).map(([name, v]) => [name, viewFromBlender(v)]));
