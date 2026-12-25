import { handleAssist } from '../server/assist.js';
export default function handler(req, res) {
  return handleAssist(req, res);
}
