import { expect } from 'chai';
import request from 'supertest';
import { MongoMemoryServer } from 'mongodb-memory-server';
import app from '../app.js';
import { connectDB, disconnectDB } from '../db.js';

let mongo;

describe('Dog Adoption Platform API', function () {
  this.timeout(20000);

  before(async () => {
    mongo = await MongoMemoryServer.create();
    const uri = mongo.getUri();
    await connectDB(uri);
  });

  after(async () => {
    await disconnectDB();
    await mongo.stop();
  });

  let tokenUser1;
  let tokenUser2;
  let dogId;

  it('registers and logs in users', async () => {
    await request(app).post('/api/auth/register').send({ username: 'alice', password: 'password123' }).expect(201);
    await request(app).post('/api/auth/register').send({ username: 'bob', password: 'password123' }).expect(201);

    const l1 = await request(app).post('/api/auth/login').send({ username: 'alice', password: 'password123' }).expect(200);
    tokenUser1 = l1.body.token;

    const l2 = await request(app).post('/api/auth/login').send({ username: 'bob', password: 'password123' }).expect(200);
    tokenUser2 = l2.body.token;
  });

  it('user1 registers a dog', async () => {
    const res = await request(app).post('/api/dogs')
      .set('Authorization', `Bearer ${tokenUser1}`)
      .send({ name: 'Rex', description: 'Friendly pup' })
      .expect(201);
    dogId = res.body._id;
  });

  it('user1 cannot adopt their own dog', async () => {
    await request(app).post(`/api/dogs/${dogId}/adopt`)
      .set('Authorization', `Bearer ${tokenUser1}`)
      .send({ thankYouMessage: 'Thanks!' })
      .expect(403);
  });

  it('user2 adopts the dog', async () => {
    const res = await request(app).post(`/api/dogs/${dogId}/adopt`)
      .set('Authorization', `Bearer ${tokenUser2}`)
      .send({ thankYouMessage: 'Thanks for caring!' })
      .expect(200);
    expect(res.body.status).to.equal('adopted');
  });

  it('dog cannot be adopted twice', async () => {
    await request(app).post(`/api/dogs/${dogId}/adopt`)
      .set('Authorization', `Bearer ${tokenUser2}`)
      .expect(409);
  });

  it('owner cannot remove adopted dog', async () => {
    await request(app).delete(`/api/dogs/${dogId}`)
      .set('Authorization', `Bearer ${tokenUser1}`)
      .expect(409);
  });

  it('lists registered dogs for owner with pagination', async () => {
    const res = await request(app).get(`/api/dogs/me?status=adopted&page=1&limit=10`)
      .set('Authorization', `Bearer ${tokenUser1}`)
      .expect(200);
    expect(res.body).to.have.keys(['page','limit','total','items']);
  });

  it('lists adopted dogs for adopter', async () => {
    const res = await request(app).get(`/api/dogs/me/adopted?page=1&limit=10`)
      .set('Authorization', `Bearer ${tokenUser2}`)
      .expect(200);
    expect(res.body.total).to.equal(1);
  });
});
