// Shell steps to run a code block on the student's machine (e.g. MongoDB
// examples: a browser cannot open the TCP connection a database needs).
import { detectDependencies } from './stackblitz.js';

export function localSteps(source, env) {
  const isModule = /^\s*(import\s[^(]|export\s)/m.test(source);
  const file = isModule ? 'index.mjs' : 'index.js';
  const deps = Object.keys(detectDependencies(source));
  const usesDotenv = /dotenv/.test(source);
  const lines = ['mkdir example && cd example', 'npm init -y'];
  if (deps.length) lines.push(`npm install ${deps.join(' ')}`);
  lines.push(`# save the code above as ${file}`);
  if (env) {
    lines.push(`# put your connection string (e.g. from MongoDB Atlas) in .env`);
    lines.push(`echo '${env}=mongodb+srv://<user>:<password>@<cluster>/easylib' > .env`);
  }
  lines.push(env && !usesDotenv ? `node --env-file=.env ${file}   # Node.js >= 20.6` : `node ${file}`);
  const notes = [];
  if (/mongodb:\/\/localhost/.test(source)) {
    notes.push('Connects to a local MongoDB: to use a remote one (e.g. MongoDB Atlas), replace the connection string.');
  }
  return { script: lines.join('\n'), notes };
}
