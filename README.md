# EXPRIX — Expression Evaluation System

**3rd Semester Engineering | Data Structures and Applications (DSA) Mini-Project**  
**Core Concept:** Stack Data Structure (LIFO)

## Folder Structure

- `index.html` — Complete interactive web application (Home, Evaluator, Stack Visualizer, Learn Stacks, Algorithms, About Project)
- `css/styles.css` — Dark glassmorphism UI, responsive layout, and stack animations
- `js/stack-engine.js` — Pure JavaScript Stack ADT, tokenizer, syntax validator, Infix-to-Postfix converter, and Postfix evaluator
- `js/app.js` — Interactive UI controller, step-by-step playback, calculation history, and LIFO sandbox
- `c-implementation/expr_eval.c` — Separate standalone C programming implementation for lab evaluation

## Running Locally

### Web Application
Simply open `index.html` in any modern web browser, or serve the folder via any static server.

### C Implementation (Optional)
```bash
gcc c-implementation/expr_eval.c -o expr_eval
./expr_eval
```
