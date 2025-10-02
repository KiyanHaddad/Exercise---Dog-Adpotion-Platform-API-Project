import jwt from 'jsonwebtoken';
import { User } from '../models/User.js';

export async function register(req, res) {
  try {
    const { username, password } = req.body || {};
    if (!username || !password) return res.status(400).json({ error: 'username and password are required' });
    const exists = await User.findOne({ username });
    if (exists) return res.status(409).json({ error: 'username already exists' });
    const passwordHash = await User.hashPassword(password);
    const user = await User.create({ username, passwordHash });
    return res.status(201).json({ id: user._id.toString(), username: user.username });
  } catch (e) {
    return res.status(500).json({ error: 'Server error', details: e.message });
  }
}

export async function login(req, res) {
  try {
    const { username, password } = req.body || {};
    if (!username || !password) return res.status(400).json({ error: 'username and password are required' });
    const user = await User.findOne({ username });
    if (!user) return res.status(401).json({ error: 'Invalid credentials' });
    const ok = await user.comparePassword(password);
    if (!ok) return res.status(401).json({ error: 'Invalid credentials' });
    const token = jwt.sign({ id: user._id.toString(), username: user.username }, process.env.JWT_SECRET, { expiresIn: '24h' });
    return res.json({ token, expiresIn: 24 * 3600 });
  } catch (e) {
    return res.status(500).json({ error: 'Server error', details: e.message });
  }
}
