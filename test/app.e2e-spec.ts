import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { AppModule } from './../src/app.module.js';

describe('AppController (e2e)', () => {
  let app: INestApplication<App>;

  beforeEach(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    await app.init();
  });

  it('/ (GET)', () => {
    return request(app.getHttpServer())
      .get('/')
      .expect(200)
      .expect('Hello World!');
  });

  it('/users (GET) sin token responde 401', () => {
    return request(app.getHttpServer()).get('/users').expect(401);
  });

  it('/clients (GET) sin token responde 401', () => {
    return request(app.getHttpServer()).get('/clients').expect(401);
  });

  it('/installations (GET) sin token responde 401', () => {
    return request(app.getHttpServer()).get('/installations').expect(401);
  });

  it('/devices (GET) sin token responde 401', () => {
    return request(app.getHttpServer()).get('/devices').expect(401);
  });

  it('/services (GET) sin token responde 401', () => {
    return request(app.getHttpServer()).get('/services').expect(401);
  });

  it('/inspections/:id (GET) sin token responde 401', () => {
    return request(app.getHttpServer()).get('/inspections/1').expect(401);
  });

  it('/services/:id/closure (GET) sin token responde 401', () => {
    return request(app.getHttpServer()).get('/services/1/closure').expect(401);
  });

  it('/organism-families (GET) sin token responde 401', () => {
    return request(app.getHttpServer()).get('/organism-families').expect(401);
  });

  it('/cambios (GET) sin token responde 401', () => {
    return request(app.getHttpServer()).get('/cambios').expect(401);
  });

  it('/device-type-catalogs/organisms (GET) sin token responde 401', () => {
    return request(app.getHttpServer())
      .get('/device-type-catalogs/organisms')
      .expect(401);
  });

  afterEach(async () => {
    await app.close();
  });
});
