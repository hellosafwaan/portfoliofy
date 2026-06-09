import postgres from 'postgres';
import { config } from './config';

const sql = postgres(config.DATABASE_URL, {
  transform: postgres.camel,
  max: 10,
  prepare: false,
  ssl: 'require',
});

export default sql;
