## Roadmap homework

### Description
Pet project with creating web app in NestJS.

### Stack
* NodeJS
* Typescript
* NestJS
* PostgreSQL
* Docker
* TypeOrm
* Passport
* Swagger
* AWS3 SDK
* Minio
* Redis
* BullMQ
* Kafka
* Socket.io

### Setup
To setup this project you need to create .env file in project root with contents of .env.example file and fill it with your configuration.

Then install npm packages with `npm ci`.

### Usage

To run related services use `docker compose up -d`.

To run user-service `npm run start:dev:user`.

To run notification-service `npm run start:dev:notification`.

To run tests use `npm run test:e2e`.

Api documentation is available at `/api` URL.