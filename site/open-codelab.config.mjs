// Options of the site of the course, for open-codelab (https://github.com/marcorobol/open-codelab).
import { defineConfig } from 'open-codelab';

export default defineConfig({
  repo: 'unitn-software-engineering/IS-Slides',
  title: 'IS · Software Engineering Lab',
  author: 'Marco Robol',
  home: {
    title: 'Software Engineering — Lab',
    tagline: 'Lab material of the Software Engineering course, University of Trento. Read each lesson, run its examples in the browser, or open the original slides. Site by Marco Robol.',
  },
  settings: {
    content: `
## Run examples in the browser

Open a lesson and use **Run** or **Run here** beside an example. The Node.js and multi-file project examples open in StackBlitz.

## Run examples on your machine

Install [Node.js](https://nodejs.org/) and [Git](https://git-scm.com/), then clone the [course repository](https://github.com/unitn-software-engineering/IS-Slides). For a project with a \`package.json\`, run \`npm install\` in that project's folder and follow its lesson instructions.

For examples that require MongoDB, follow the lesson's **Run it on your machine** instructions and put your own \`DB_URL\` in the local project's \`.env\` file.
`,
    environment: { example: 'site/.env.example' },
  },
  // the chapters: folders "NN-Name" with their Marp deck (README.md)
  lessons: '[0-9][0-9]-*',
  // examples that need a database: commands to run them on the student's machine
  local: {
    hint: 'needs a database: it cannot run in the browser',
    env: { DB_URL: 'mongodb+srv://<user>:<password>@<cluster>/easylib' },
  },
  footer:
    'University of Trento · slides <a href="https://github.com/unitn-software-engineering/IS-Slides/blob/main/LICENSE-content">CC BY 4.0</a>, ' +
    'code <a href="https://github.com/unitn-software-engineering/IS-Slides/blob/main/LICENSE">MIT</a>',
});
