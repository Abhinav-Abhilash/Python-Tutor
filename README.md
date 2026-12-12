<div align="center">

# 🐍 Pylearn

### Watch it. Type it. See it run.

A Python course, code editor, memory visualizer and practice exercises in one browser tab.

![Next.js](https://img.shields.io/badge/Next.js-16-000000?style=for-the-badge&logo=nextdotjs&logoColor=white)
![React](https://img.shields.io/badge/React-19-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?style=for-the-badge&logo=typescript&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind-4-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white)
![Python](https://img.shields.io/badge/Python-in_the_browser-FFD43B?style=for-the-badge&logo=python&logoColor=306998)

[About](#-what-is-this-project) · [Features](#-whats-inside) · [How it teaches](#-how-it-teaches-you-python) · [Setup](#-setup) · [Credits](#-credits)

<img src="docs/front-page.png" alt="Pylearn front page" width="100%">

</div>

---

## 💡 What is this project?

Pylearn is a web app for learning Python. It puts a video course, a code editor, a memory visualizer and practice exercises on one site, so you can try each idea as soon as you hear it.

## 🎯 How useful is it?

It helps most if you're a beginner, or if you've watched tutorials but get stuck writing code on your own.

- No switching between YouTube, an editor and exercise websites.
- You can see why code behaves the way it does, not only what it prints.
- The course map shows where you are and what's left.
- Most topics need no Python installed.

It won't teach you by itself. You still have to write the code and attempt the exercises.

## 🧩 What's inside

| 📺 Learn | 🔍 Visualize | 🏋️ Practice |
| :---: | :---: | :---: |
| Bro Code's 12-hour course in 20 days and 25 topics, with an editor beside it | Line-by-line tracing of variables, objects and references, plus Python Tutor | 30 Days of Python tasks, PracticePython exercises and a mini-project per topic |

### See your code's memory

<img src="docs/visualizer.png" alt="Visualizer drawing arrows from variables to a list and a dictionary" width="100%">

### Practise what you just learned

<img src="docs/practice.png" alt="Practice screen with lesson notes and exercise checklist" width="100%">

## 🧠 How it teaches you Python

```mermaid
flowchart LR
    A["📺 Watch a topic"] --> B["⌨️ Type and run"]
    B --> C["🔍 Trace it"]
    C --> D["🏋️ Practise"]
    D --> E["✅ Tick it off"]
    E --> A
```

1. **Watch** one short topic. The video can pause when the topic ends.
2. **Type and run** code next to it. Change things and see what breaks.
3. **Trace** anything confusing in the visualizer, one line at a time.
4. **Practise** with exercises and the topic's mini-project.
5. **Tick it off** and move to the next block on the course map.

> **Example:** `backup = scores` looks like it makes a copy of a list. The visualizer shows both names pointing to the same list, so you can see why changing one changes the other.

## 🚀 Setup

Python runs in your browser through [Pyodide](https://pyodide.org). Topics using PyQt5, pygame or Flask need a local Python and VS Code. Progress and code are saved in your browser, with no account.

You need [Node.js](https://nodejs.org) 20.9 or newer and Git.

```bash
git clone https://github.com/Abhinav-Abhilash/Python-Tutor.git
cd Python-Tutor
npm install
npm run sync:content   # downloads the practice exercises
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

An internet connection is still needed: the video, the editor and Pyodide load from the web. If you use the Python Tutor embed, your code is sent to pythontutor.com.

## 📜 Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Start the development server |
| `npm run build` | Build for production |
| `npm start` | Serve the production build |
| `npm run lint` | Check the code with ESLint |
| `npm run sync:content` | Download both sets of exercises |

## 🗂️ Project layout

```
src/
  app/          front page, studio (/) and content API routes
  components/   editor, visualizer, practice view, course map
  data/         course timeline and topics
  hooks/        saved progress and settings
  lib/          Pyodide runner and tracer
scripts/        content download scripts
```

Built with Next.js, React, TypeScript, Tailwind CSS and Monaco Editor.

## 🙌 Credits

- Video course: [Bro Code](https://www.youtube.com/@BroCodez)
- [30 Days of Python](https://github.com/Asabeneh/30-Days-Of-Python) by Asabeneh
- [PracticePython](https://www.practicepython.org) by Michele Pratusevich
- [Python Tutor](https://pythontutor.com) by Philip Guo

The course and exercises belong to their authors.

---

<div align="center">

## 💛 Thank you

Thank you for checking out Pylearn,<br>and thanks to the creators above for sharing their work with learners.

**Good luck, and happy coding!** 🐍

</div>
