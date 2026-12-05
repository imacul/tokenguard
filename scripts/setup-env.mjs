import { copyFileSync, existsSync } from 'node:fs';

const source = '.env.example';
const destination = '.env';

if (!existsSync(source)) {
  console.error('Missing .env.example. Pull the latest repository changes and try again.');
  process.exit(1);
}

if (existsSync(destination)) {
  console.log('.env already exists. It was left unchanged.');
} else {
  copyFileSync(source, destination);
  console.log('Created .env from .env.example.');
  console.log('Add your private credentials to .env. This file is excluded from Git.');
}
