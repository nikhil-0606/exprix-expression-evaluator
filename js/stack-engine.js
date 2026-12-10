/**
 * EXPRIX — Stack-Based Expression Evaluation Engine
 * Pure JavaScript implementation of Stack ADT, Infix-to-Postfix Converter,
 * Postfix Evaluator, and Step-by-Step Trace Generator.
 */

(function (global) {
  'use strict';

  class Stack {
    constructor() {
      this._items = [];
    }

    push(item) {
      this._items.push(item);
    }

    pop() {
      if (this.isEmpty()) {
        throw new Error('Stack Underflow');
      }
      return this._items.pop();
    }

    peek() {
      if (this.isEmpty()) {
        return null;
      }
      return this._items[this._items.length - 1];
    }

    isEmpty() {
      return this._items.length === 0;
    }

    size() {
      return this._items.length;
    }

    toArray() {
      return this._items.slice();
    }
  }

  const OPERATORS = {
    '+': { precedence: 1, label: 'Addition' },
    '-': { precedence: 1, label: 'Subtraction' },
    '*': { precedence: 2, label: 'Multiplication' },
    '/': { precedence: 2, label: 'Division' },
    '%': { precedence: 2, label: 'Modulus' }
  };

  function isOperator(token) {
    return Object.prototype.hasOwnProperty.call(OPERATORS, token);
  }

  function isNumberToken(token) {
    return /^-?\d+(\.\d+)?$/.test(token);
  }

  function formatNumber(num) {
    if (!Number.isFinite(num)) return String(num);
    if (Object.is(num, -0)) return '0';
    const rounded = Number(num.toFixed(6));
    return String(rounded);
  }

  /**
   * Tokenize and validate an infix expression string.
   */
  function tokenizeInfix(rawExpr) {
    const expr = (rawExpr || '').trim();
    if (!expr) {
      return {
        ok: false,
        title: 'Empty Expression',
        message: 'Please enter a mathematical expression such as (5+3)*2 or 10+20/5.'
      };
    }

    const tokens = [];
    let i = 0;

    while (i < expr.length) {
      const ch = expr[i];

      if (/\s/.test(ch)) {
        i++;
        continue;
      }

      // Check for unary minus or plus preceding a number
      const prevToken = tokens.length > 0 ? tokens[tokens.length - 1] : null;
      const expectsOperand =
        prevToken === null || prevToken === '(' || isOperator(prevToken);

      if ((ch === '-' || ch === '+') && expectsOperand) {
        // Look ahead past optional whitespace for digits
        let j = i + 1;
        while (j < expr.length && /\s/.test(expr[j])) j++;
        if (j < expr.length && (/\d/.test(expr[j]) || expr[j] === '.')) {
          if (ch === '-') {
            // Parse negative number literal
            const numRes = readNumber(expr, j, '-');
            if (!numRes.ok) return numRes;
            tokens.push(numRes.token);
            i = numRes.nextIndex;
            continue;
          } else {
            // Unary plus: simply read the positive number
            const numRes = readNumber(expr, j, '');
            if (!numRes.ok) return numRes;
            tokens.push(numRes.token);
            i = numRes.nextIndex;
            continue;
          }
        }
      }

      if (/\d/.test(ch) || ch === '.') {
        const numRes = readNumber(expr, i, '');
        if (!numRes.ok) return numRes;
        tokens.push(numRes.token);
        i = numRes.nextIndex;
        continue;
      }

      if (ch === '(' || ch === ')' || isOperator(ch)) {
        tokens.push(ch);
        i++;
        continue;
      }

      return {
        ok: false,
        title: 'Unsupported Character',
        message: `Unexpected character '${ch}' at position ${i + 1}. Only numbers, +, -, *, /, %, (, and ) are allowed.`
      };
    }

    const syntaxCheck = validateTokens(tokens);
    if (!syntaxCheck.ok) {
      return syntaxCheck;
    }

    return { ok: true, tokens };
  }

  function readNumber(expr, startIdx, signPrefix) {
    let i = startIdx;
    let dotCount = 0;
    let numStr = '';

    while (i < expr.length && (/\d/.test(expr[i]) || expr[i] === '.')) {
      if (expr[i] === '.') {
        dotCount++;
        if (dotCount > 1) {
          return {
            ok: false,
            title: 'Invalid Number Format',
            message: `Multiple decimal points found near position ${i + 1}.`
          };
        }
      }
      numStr += expr[i];
      i++;
    }

    if (numStr === '.' || numStr.endsWith('.')) {
      return {
        ok: false,
        title: 'Invalid Number Format',
        message: `Incomplete decimal number near position ${startIdx + 1}.`
      };
    }

    return {
      ok: true,
      token: signPrefix + numStr,
      nextIndex: i
    };
  }

  function validateTokens(tokens) {
    if (tokens.length === 0) {
      return {
        ok: false,
        title: 'Empty Expression',
        message: 'Please enter a valid mathematical expression.'
      };
    }

    let parenBalance = 0;

    for (let i = 0; i < tokens.length; i++) {
      const curr = tokens[i];
      const prev = i > 0 ? tokens[i - 1] : null;

      if (curr === '(') {
        parenBalance++;
        if (prev !== null && (isNumberToken(prev) || prev === ')')) {
          return {
            ok: false,
            title: 'Missing Operator',
            message: `Missing operator between '${prev}' and '('. Did you mean '${prev}*('?`
          };
        }
      } else if (curr === ')') {
        parenBalance--;
        if (parenBalance < 0) {
          return {
            ok: false,
            title: 'Mismatched Parentheses',
            message: `Unexpected closing ')' at token ${i + 1} without a matching '('.`
          };
        }
        if (prev === '(') {
          return {
            ok: false,
            title: 'Empty Parentheses',
            message: `Empty parentheses '()' are not allowed.`
          };
        }
        if (prev !== null && isOperator(prev)) {
          return {
            ok: false,
            title: 'Invalid Syntax',
            message: `Operator '${prev}' cannot appear right before ')'.`
          };
        }
      } else if (isOperator(curr)) {
        if (prev === null) {
          return {
            ok: false,
            title: 'Invalid Leading Operator',
            message: `Expression cannot start with operator '${curr}'.`
          };
        }
        if (prev === '(') {
          return {
            ok: false,
            title: 'Invalid Operator Placement',
            message: `Binary operator '${curr}' cannot immediately follow '('.`
          };
        }
        if (isOperator(prev)) {
          return {
            ok: false,
            title: 'Consecutive Operators',
            message: `Unexpected operator '${curr}' immediately after '${prev}'.`
          };
        }
        if (i === tokens.length - 1) {
          return {
            ok: false,
            title: 'Trailing Operator',
            message: `Expression cannot end with operator '${curr}'. Missing right operand.`
          };
        }
      } else if (isNumberToken(curr)) {
        if (prev !== null && (prev === ')' || isNumberToken(prev))) {
          return {
            ok: false,
            title: 'Missing Operator',
            message: `Missing operator between '${prev}' and '${curr}'.`
          };
        }
      }
    }

    if (parenBalance > 0) {
      return {
        ok: false,
        title: 'Unclosed Parenthesis',
        message: `Found ${parenBalance} unclosed '(' parenthesis. Add a matching ')'.`
      };
    }

    return { ok: true };
  }

  /**
   * Convert Infix tokens to Postfix tokens and build Phase 1 trace.
   */
  function convertInfixToPostfix(infixTokens) {
    const stack = new Stack();
    const postfix = [];
    const steps = [];
    const tableRows = [];

    steps.push({
      phase: 'conversion',
      tokenIndex: -1,
      token: 'START',
      opType: 'IDLE',
      opBadge: 'INIT',
      headline: 'Step 1: Initialize Infix → Postfix Conversion',
      explanation: 'Initialize an empty Operator Stack (TOP = -1) and empty Postfix output buffer.',
      stack: [],
      output: [],
      aluText: 'Operator Stack ready',
      aluActive: false
    });

    for (let idx = 0; idx < infixTokens.length; idx++) {
      const token = infixTokens[idx];

      if (isNumberToken(token)) {
        postfix.push(token);
        const stepObj = {
          phase: 'conversion',
          tokenIndex: idx,
          token,
          opType: 'OUTPUT',
          opBadge: `APPEND ${token}`,
          headline: `Read operand '${token}' → Append to Postfix`,
          explanation: `Operands go directly into the Postfix output in their original relative order.`,
          stack: stack.toArray(),
          output: postfix.slice(),
          aluText: `Output += ${token}`,
          aluActive: false
        };
        steps.push(stepObj);
        tableRows.push({
          stepNo: tableRows.length + 1,
          token,
          action: `Append operand '${token}' to Postfix`,
          stackStr: formatStackText(stack.toArray()),
          outputStr: postfix.join(' '),
          traceStepIndex: steps.length - 1
        });
      } else if (token === '(') {
        stack.push(token);
        const stepObj = {
          phase: 'conversion',
          tokenIndex: idx,
          token,
          opType: 'PUSH',
          opBadge: `PUSH '('`,
          headline: `Read '(' → PUSH onto Operator Stack`,
          explanation: `Opening parenthesis '(' acts as a boundary marker and is pushed onto the stack.`,
          stack: stack.toArray(),
          output: postfix.slice(),
          aluText: `Stack.push('(')`,
          aluActive: false
        };
        steps.push(stepObj);
        tableRows.push({
          stepNo: tableRows.length + 1,
          token,
          action: `PUSH '(' onto Operator Stack`,
          stackStr: formatStackText(stack.toArray()),
          outputStr: postfix.join(' '),
          traceStepIndex: steps.length - 1
        });
      } else if (token === ')') {
        while (!stack.isEmpty() && stack.peek() !== '(') {
          const popped = stack.pop();
          postfix.push(popped);
          steps.push({
            phase: 'conversion',
            tokenIndex: idx,
            token,
            opType: 'POP',
            opBadge: `POP '${popped}'`,
            headline: `Read ')' → POP '${popped}' to Postfix`,
            explanation: `Pop operators from the stack to Postfix until the matching '(' is reached.`,
            stack: stack.toArray(),
            output: postfix.slice(),
            aluText: `Popped '${popped}' → Postfix`,
            aluActive: false
          });
          tableRows.push({
            stepNo: tableRows.length + 1,
            token,
            action: `POP '${popped}' → Output`,
            stackStr: formatStackText(stack.toArray()),
            outputStr: postfix.join(' '),
            traceStepIndex: steps.length - 1
          });
        }

        if (!stack.isEmpty() && stack.peek() === '(') {
          stack.pop();
          steps.push({
            phase: 'conversion',
            tokenIndex: idx,
            token,
            opType: 'POP',
            opBadge: `POP '('`,
            headline: `Discard matching '(' from Stack`,
            explanation: `Found matching '(' at top of stack; pop and discard it (parentheses are omitted in Postfix).`,
            stack: stack.toArray(),
            output: postfix.slice(),
            aluText: `Discarded '('`,
            aluActive: false
          });
          tableRows.push({
            stepNo: tableRows.length + 1,
            token,
            action: `POP & discard '('`,
            stackStr: formatStackText(stack.toArray()),
            outputStr: postfix.join(' '),
            traceStepIndex: steps.length - 1
          });
        }
      } else if (isOperator(token)) {
        const currPrec = OPERATORS[token].precedence;
        while (
          !stack.isEmpty() &&
          stack.peek() !== '(' &&
          OPERATORS[stack.peek()].precedence >= currPrec
        ) {
          const popped = stack.pop();
          postfix.push(popped);
          steps.push({
            phase: 'conversion',
            tokenIndex: idx,
            token,
            opType: 'POP',
            opBadge: `POP '${popped}'`,
            headline: `Precedence Check → POP '${popped}' before '${token}'`,
            explanation: `Top operator '${popped}' (prec ${OPERATORS[popped].precedence}) >= '${token}' (prec ${currPrec}), so pop '${popped}' to Postfix.`,
            stack: stack.toArray(),
            output: postfix.slice(),
            aluText: `Prec('${popped}') >= Prec('${token}')`,
            aluActive: false
          });
          tableRows.push({
            stepNo: tableRows.length + 1,
            token,
            action: `POP '${popped}' (higher/equal prec)`,
            stackStr: formatStackText(stack.toArray()),
            outputStr: postfix.join(' '),
            traceStepIndex: steps.length - 1
          });
        }

        stack.push(token);
        steps.push({
          phase: 'conversion',
          tokenIndex: idx,
          token,
          opType: 'PUSH',
          opBadge: `PUSH '${token}'`,
          headline: `PUSH operator '${token}' onto Stack`,
          explanation: `Push '${token}' (${OPERATORS[token].label}, precedence ${currPrec}) onto the Operator Stack.`,
          stack: stack.toArray(),
          output: postfix.slice(),
          aluText: `Stack.push('${token}')`,
          aluActive: false
        });
        tableRows.push({
          stepNo: tableRows.length + 1,
          token,
          action: `PUSH '${token}' onto Stack`,
          stackStr: formatStackText(stack.toArray()),
          outputStr: postfix.join(' '),
          traceStepIndex: steps.length - 1
        });
      }
    }

    // Drain remaining operators
    while (!stack.isEmpty()) {
      const popped = stack.pop();
      postfix.push(popped);
      steps.push({
        phase: 'conversion',
        tokenIndex: infixTokens.length,
        token: 'END',
        opType: 'POP',
        opBadge: `POP '${popped}'`,
        headline: `End of Infix → POP remaining '${popped}'`,
        explanation: `All input tokens scanned. Pop remaining operator '${popped}' from stack to Postfix output.`,
        stack: stack.toArray(),
        output: postfix.slice(),
        aluText: `Drain '${popped}' → Output`,
        aluActive: false
      });
      tableRows.push({
        stepNo: tableRows.length + 1,
        token: 'END',
        action: `POP remaining '${popped}' → Output`,
        stackStr: formatStackText(stack.toArray()),
        outputStr: postfix.join(' '),
        traceStepIndex: steps.length - 1
      });
    }

    return { postfix, steps, tableRows };
  }

  /**
   * Evaluate Postfix tokens using Operand Stack and build Phase 2 trace.
   */
  function evaluatePostfix(postfixTokens, stepOffset) {
    const stack = new Stack();
    const steps = [];
    const tableRows = [];

    steps.push({
      phase: 'evaluation',
      tokenIndex: -1,
      token: 'POSTFIX',
      opType: 'IDLE',
      opBadge: 'READ POSTFIX',
      headline: `Step 2: Read Postfix Expression (${postfixTokens.join(' ')})`,
      explanation: `Conversion complete! Now scan Postfix tokens left-to-right using an empty Operand Stack.`,
      stack: [],
      output: postfixTokens.slice(),
      aluText: 'Operand Stack ready',
      aluActive: false
    });

    for (let idx = 0; idx < postfixTokens.length; idx++) {
      const token = postfixTokens[idx];

      if (isNumberToken(token)) {
        const val = Number(token);
        const formatted = formatNumber(val);
        stack.push(val);

        steps.push({
          phase: 'evaluation',
          tokenIndex: idx,
          token,
          opType: 'PUSH',
          opBadge: `PUSH ${formatted}`,
          headline: `Read operand '${formatted}' → PUSH onto Stack`,
          explanation: `Token '${formatted}' is an operand, so push it onto the Operand Stack (TOP = ${stack.size() - 1}).`,
          stack: stack.toArray().map(formatNumber),
          output: postfixTokens.slice(),
          aluText: `Stack.push(${formatted})`,
          aluActive: false
        });

        tableRows.push({
          stepNo: tableRows.length + 1,
          token,
          action: `PUSH operand ${formatted}`,
          stackStr: formatStackText(stack.toArray().map(formatNumber)),
          operationStr: '—',
          traceStepIndex: stepOffset + steps.length - 1
        });
      } else if (isOperator(token)) {
        if (stack.size() < 2) {
          return {
            ok: false,
            title: 'Evaluation Error',
            message: `Insufficient operands in stack for operator '${token}'.`
          };
        }

        const rightOp = stack.pop();
        const leftOp = stack.pop();
        const leftStr = formatNumber(leftOp);
        const rightStr = formatNumber(rightOp);

        // Step A: Pop two operands
        steps.push({
          phase: 'evaluation',
          tokenIndex: idx,
          token,
          opType: 'POP',
          opBadge: `POP ${rightStr}, ${leftStr}`,
          headline: `Operator '${token}' → POP operands ${rightStr} and ${leftStr}`,
          explanation: `Pop top element (${rightStr}) as right operand, and next element (${leftStr}) as left operand.`,
          stack: stack.toArray().map(formatNumber),
          output: postfixTokens.slice(),
          aluText: `${leftStr} ${token} ${rightStr} = ?`,
          aluActive: true
        });

        // Division / Modulus by zero check
        if ((token === '/' || token === '%') && rightOp === 0) {
          return {
            ok: false,
            title: token === '/' ? 'Division by Zero Error' : 'Modulo by Zero Error',
            message: `Cannot evaluate ${leftStr} ${token} 0. Division or modulus by zero is undefined.`
          };
        }

        let res;
        switch (token) {
          case '+': res = leftOp + rightOp; break;
          case '-': res = leftOp - rightOp; break;
          case '*': res = leftOp * rightOp; break;
          case '/': res = leftOp / rightOp; break;
          case '%': res = leftOp % rightOp; break;
        }

        const resStr = formatNumber(res);
        stack.push(res);

        // Step B: Perform operation and push result back
        steps.push({
          phase: 'evaluation',
          tokenIndex: idx,
          token,
          opType: 'PUSH',
          opBadge: `PUSH ${resStr}`,
          headline: `Compute ${leftStr} ${token} ${rightStr} = ${resStr} → PUSH ${resStr}`,
          explanation: `Perform ${OPERATORS[token].label.toLowerCase()} (${leftStr} ${token} ${rightStr} = ${resStr}) and push the result back onto the stack.`,
          stack: stack.toArray().map(formatNumber),
          output: postfixTokens.slice(),
          aluText: `${leftStr} ${token} ${rightStr} = ${resStr}`,
          aluActive: true
        });

        tableRows.push({
          stepNo: tableRows.length + 1,
          token,
          action: `POP ${rightStr}, ${leftStr} → PUSH ${resStr}`,
          stackStr: formatStackText(stack.toArray().map(formatNumber)),
          operationStr: `${leftStr} ${token} ${rightStr} = ${resStr}`,
          traceStepIndex: stepOffset + steps.length - 1
        });
      }
    }

    if (stack.size() !== 1) {
      return {
        ok: false,
        title: 'Malformed Expression',
        message: 'Evaluation finished with unexpected stack state.'
      };
    }

    const finalValue = stack.peek();
    const finalStr = formatNumber(finalValue);

    steps.push({
      phase: 'evaluation',
      tokenIndex: postfixTokens.length,
      token: 'DONE',
      opType: 'DONE',
      opBadge: `ANSWER: ${finalStr}`,
      headline: `Final Answer: ${finalStr}`,
      explanation: `All postfix tokens have been evaluated. The remaining value at TOP of the stack (${finalStr}) is the final answer!`,
      stack: [finalStr],
      output: postfixTokens.slice(),
      aluText: `Result = ${finalStr}`,
      aluActive: true
    });

    return {
      ok: true,
      result: finalValue,
      resultFormatted: finalStr,
      steps,
      tableRows
    };
  }

  function formatStackText(arr) {
    return arr.length === 0 ? '[empty]' : `[${arr.join(', ')}]`;
  }

  /**
   * Full pipeline entry point: Validate -> Tokenize -> Convert -> Evaluate
   */
  function runExpression(rawExpression) {
    const tokenized = tokenizeInfix(rawExpression);
    if (!tokenized.ok) {
      return tokenized;
    }

    const infixTokens = tokenized.tokens;
    const conv = convertInfixToPostfix(infixTokens);
    const evalRes = evaluatePostfix(conv.postfix, conv.steps.length);

    if (!evalRes.ok) {
      return evalRes;
    }

    const allSingleChar = conv.postfix.every((t) => t.length === 1);

    return {
      ok: true,
      rawExpression: rawExpression.trim(),
      infixTokens,
      postfixTokens: conv.postfix,
      postfixSpaced: conv.postfix.join(' '),
      postfixCompact: allSingleChar ? conv.postfix.join('') : null,
      result: evalRes.result,
      resultFormatted: evalRes.resultFormatted,
      conversionSteps: conv.steps,
      evaluationSteps: evalRes.steps,
      allSteps: conv.steps.concat(evalRes.steps),
      conversionTable: conv.tableRows,
      evaluationTable: evalRes.tableRows
    };
  }

  global.ExprEngine = {
    Stack,
    runExpression
  };
})(window);
