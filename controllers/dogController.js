import { Dog } from '../models/Dog.js';

export async function createDog(req, res) {
  try {
    const { name, description } = req.body || {};
    if (!name) return res.status(400).json({ error: 'name is required' });
    const dog = await Dog.create({ name, description, owner: req.user.id });
    res.status(201).json(dog);
  } catch (e) {
    res.status(500).json({ error: 'Server error', details: e.message });
  }
}

export async function adoptDog(req, res) {
  try {
    const { id } = req.params;
    const { thankYouMessage } = req.body || {};
    const dog = await Dog.findById(id);
    if (!dog) return res.status(404).json({ error: 'Dog not found' });
    if (dog.status === 'adopted') return res.status(409).json({ error: 'Dog already adopted' });
    if (dog.owner.toString() === req.user.id) return res.status(403).json({ error: 'Owners cannot adopt their own dogs' });
    dog.status = 'adopted';
    dog.adoptedBy = req.user.id;
    dog.thankYouMessage = thankYouMessage || null;
    await dog.save();
    res.json(dog);
  } catch (e) {
    res.status(500).json({ error: 'Server error', details: e.message });
  }
}

export async function removeDog(req, res) {
  try {
    const { id } = req.params;
    const dog = await Dog.findById(id);
    if (!dog) return res.status(404).json({ error: 'Dog not found' });
    if (dog.owner.toString() !== req.user.id) return res.status(403).json({ error: 'Not your dog' });
    if (dog.status === 'adopted') return res.status(409).json({ error: 'Cannot remove an adopted dog' });
    await dog.deleteOne();
    res.status(204).send();
  } catch (e) {
    res.status(500).json({ error: 'Server error', details: e.message });
  }
}

export async function listMyDogs(req, res) {
  try {
    const { status } = req.query;
    const page = Math.max(parseInt(req.query.page || '1', 10), 1);
    const limit = Math.min(Math.max(parseInt(req.query.limit || '10', 10), 1), 100);
    const filter = { owner: req.user.id };
    if (status) filter.status = status;
    const [items, total] = await Promise.all([
      Dog.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit),
      Dog.countDocuments(filter),
    ]);
    res.json({ page, limit, total, items });
  } catch (e) {
    res.status(500).json({ error: 'Server error', details: e.message });
  }
}

export async function listMyAdoptions(req, res) {
  try {
    const page = Math.max(parseInt(req.query.page || '1', 10), 1);
    const limit = Math.min(Math.max(parseInt(req.query.limit || '10', 10), 1), 100);
    const filter = { adoptedBy: req.user.id };
    const [items, total] = await Promise.all([
      Dog.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit),
      Dog.countDocuments(filter),
    ]);
    res.json({ page, limit, total, items });
  } catch (e) {
    res.status(500).json({ error: 'Server error', details: e.message });
  }
}
