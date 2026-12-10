/*
 * EXPRIX - Expression Evaluation System (Standalone C Implementation)
 * Subject: Data Structures and Applications (DSA) - 3rd Semester Engineering
 * Concept: Stack Data Structure (Array-based Operator & Operand Stacks)
 *
 * Kept separate from the HTML/CSS/JS web application.
 */

#include <ctype.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

#define MAX_SIZE 256

/* Character stack for Infix -> Postfix conversion */
typedef struct {
    char items[MAX_SIZE];
    int top;
} CharStack;

/* Integer/Double stack for Postfix Evaluation */
typedef struct {
    double items[MAX_SIZE];
    int top;
} NumStack;

void initCharStack(CharStack *s) { s->top = -1; }
int isCharEmpty(const CharStack *s) { return s->top == -1; }
void pushChar(CharStack *s, char c) {
    if (s->top < MAX_SIZE - 1) s->items[++(s->top)] = c;
}
char popChar(CharStack *s) {
    return isCharEmpty(s) ? '\0' : s->items[(s->top)--];
}
char peekChar(const CharStack *s) {
    return isCharEmpty(s) ? '\0' : s->items[s->top];
}

void initNumStack(NumStack *s) { s->top = -1; }
int isNumEmpty(const NumStack *s) { return s->top == -1; }
void pushNum(NumStack *s, double val) {
    if (s->top < MAX_SIZE - 1) s->items[++(s->top)] = val;
}
double popNum(NumStack *s) {
    return isNumEmpty(s) ? 0.0 : s->items[(s->top)--];
}

int isOperator(char c) {
    return c == '+' || c == '-' || c == '*' || c == '/' || c == '%';
}

int precedence(char op) {
    if (op == '*' || op == '/' || op == '%') return 2;
    if (op == '+' || op == '-') return 1;
    return 0;
}

/* Convert infix string into space-delimited postfix string */
int infixToPostfix(const char *infix, char *postfix) {
    CharStack opStack;
    initCharStack(&opStack);

    int i = 0, k = 0;
    int len = (int)strlen(infix);

    while (i < len) {
        char ch = infix[i];

        if (isspace((unsigned char)ch)) {
            i++;
            continue;
        }

        if (isdigit((unsigned char)ch)) {
            while (i < len && (isdigit((unsigned char)infix[i]) || infix[i] == '.')) {
                postfix[k++] = infix[i++];
            }
            postfix[k++] = ' ';
            continue;
        }

        if (ch == '(') {
            pushChar(&opStack, ch);
        } else if (ch == ')') {
            while (!isCharEmpty(&opStack) && peekChar(&opStack) != '(') {
                postfix[k++] = popChar(&opStack);
                postfix[k++] = ' ';
            }
            if (isCharEmpty(&opStack)) {
                printf("Error: Mismatched closing parenthesis ')'.\n");
                return 0;
            }
            popChar(&opStack); /* Discard '(' */
        } else if (isOperator(ch)) {
            while (!isCharEmpty(&opStack) && peekChar(&opStack) != '(' &&
                   precedence(peekChar(&opStack)) >= precedence(ch)) {
                postfix[k++] = popChar(&opStack);
                postfix[k++] = ' ';
            }
            pushChar(&opStack, ch);
        } else {
            printf("Error: Unsupported character '%c'.\n", ch);
            return 0;
        }
        i++;
    }

    while (!isCharEmpty(&opStack)) {
        char topOp = popChar(&opStack);
        if (topOp == '(') {
            printf("Error: Unclosed opening parenthesis '('.\n");
            return 0;
        }
        postfix[k++] = topOp;
        postfix[k++] = ' ';
    }

    if (k > 0 && postfix[k - 1] == ' ') k--;
    postfix[k] = '\0';
    return 1;
}

/* Evaluate space-delimited postfix expression */
int evaluatePostfix(const char *postfix, double *result) {
    NumStack valStack;
    initNumStack(&valStack);

    int i = 0;
    int len = (int)strlen(postfix);

    while (i < len) {
        if (isspace((unsigned char)postfix[i])) {
            i++;
            continue;
        }

        if (isdigit((unsigned char)postfix[i])) {
            char *endPtr = NULL;
            double val = strtod(&postfix[i], &endPtr);
            pushNum(&valStack, val);
            i = (int)(endPtr - postfix);
            continue;
        }

        if (isOperator(postfix[i])) {
            if (valStack.top < 1) {
                printf("Error: Invalid expression (insufficient operands).\n");
                return 0;
            }
            double b = popNum(&valStack);
            double a = popNum(&valStack);
            char op = postfix[i];

            if ((op == '/' || op == '%') && b == 0.0) {
                printf("Error: Division or modulo by zero.\n");
                return 0;
            }

            switch (op) {
                case '+': pushNum(&valStack, a + b); break;
                case '-': pushNum(&valStack, a - b); break;
                case '*': pushNum(&valStack, a * b); break;
                case '/': pushNum(&valStack, a / b); break;
                case '%': pushNum(&valStack, (long long)a % (long long)b); break;
            }
        }
        i++;
    }

    if (valStack.top != 0) {
        printf("Error: Malformed expression.\n");
        return 0;
    }

    *result = popNum(&valStack);
    return 1;
}

int main(void) {
    char infix[MAX_SIZE];
    char postfix[MAX_SIZE * 2];
    double answer = 0.0;

    printf("=== EXPRIX: Expression Evaluation System (C) ===\n");
    printf("Enter an infix expression (e.g., (5+3)*2): ");

    if (!fgets(infix, sizeof(infix), stdin)) {
        return 1;
    }
    infix[strcspn(infix, "\r\n")] = '\0';

    if (infixToPostfix(infix, postfix)) {
        printf("Postfix Expression: %s\n", postfix);
        if (evaluatePostfix(postfix, &answer)) {
            printf("Evaluated Result  : %.6g\n", answer);
        }
    }

    return 0;
}
