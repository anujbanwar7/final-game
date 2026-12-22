export interface Puzzle {
  title: string;
  filename: string;
  bug: string;
  goal: string;
  code: string;
  solution: string;
  hint: string;
  output: string;
  explanation: string;
}
export type CheckResult = { ok: boolean; message: string; output?: string };
const header = '#include <iostream>\nusing namespace std;\n\n';
export const puzzles: Puzzle[] = [
  { title:'The missing mark', filename:'hello.cpp', bug:'Syntax error', goal:'Print Hello, World!',
    code:header+'int main() {\n    cout << "Hello, World!"\n    return 0;\n}',
    solution:header+'int main() {\n    cout << "Hello, World!";\n    return 0;\n}',
    hint:'Every C++ statement needs a semicolon at the end. Look at the cout line.',
    output:'Hello, World!', explanation:'A semicolon terminates the cout statement.' },
  { title:'Wrong direction', filename:'score.cpp', bug:'Operator error', goal:'Print Score: 10',
    code:header+'int main() {\n    int score = 10;\n    cout >> "Score: " << score;\n    return 0;\n}',
    solution:header+'int main() {\n    int score = 10;\n    cout << "Score: " << score;\n    return 0;\n}',
    hint:'cout uses the insertion operator <<, not the extraction operator >>.',
    output:'Score: 10', explanation:'The insertion operator << sends data to the output stream.' },
  { title:'Typo trouble', filename:'energy.cpp', bug:'Keyword typo', goal:'Print Energy: 100',
    code:header+'int main() {\n    int energy = 100;\n    cout << "Energy: " << energy;\n    retrun 0;\n}',
    solution:header+'int main() {\n    int energy = 100;\n    cout << "Energy: " << energy;\n    return 0;\n}',
    hint:'One keyword has its letters in the wrong order.',
    output:'Energy: 100', explanation:'The correct C++ keyword is return.' },
  { title:'Check your logic', filename:'unlock.cpp', bug:'Logic error', goal:'Test whether score equals 10.',
    code:header+'int main() {\n    int score = 5;\n    if (score = 10) {\n        cout << "Unlocked";\n    } else {\n        cout << "Locked";\n    }\n    return 0;\n}',
    solution:header+'int main() {\n    int score = 5;\n    if (score == 10) {\n        cout << "Unlocked";\n    } else {\n        cout << "Locked";\n    }\n    return 0;\n}',
    hint:'A single = assigns a value. Use == to compare two values.',
    output:'Locked', explanation:'== compares the variables without assigning a new value.' },
  { title:'One too many', filename:'count.cpp', bug:'Loop boundary', goal:'Print the numbers 0 through 4.',
    code:header+'int main() {\n    for (int i = 0; i <= 5; i++) {\n        cout << i << " ";\n    }\n    return 0;\n}',
    solution:header+'int main() {\n    for (int i = 0; i < 5; i++) {\n        cout << i << " ";\n    }\n    return 0;\n}',
    hint:'Which comparison stops the loop before it reaches 5?',
    output:'0 1 2 3 4', explanation:'i < 5 stops before printing 5.' }
];

// Tokenize the small teaching snippets, preserving whitespace inside string literals.
// No user-submitted code is executed.
function normalized(code: string): string {
  return (code.match(/"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|\/\/[^\n]*|\/\*[\s\S]*?\*\/|\s+|[^\s]/g) ?? [])
    .filter(token => !/^\s|^\/\/|^\/\*/.test(token)).join('');
}
export function checkPuzzle(index: number, code: string): CheckResult {
  const puzzle = puzzles[index];
  if (!puzzle || typeof code !== 'string' || code.length > 10000) return {ok:false,message:'Invalid challenge or code.'};
  if (normalized(code) === normalized(puzzle.solution)) return {ok:true,message:puzzle.explanation,output:puzzle.output};
  if (index === 4 && normalized(code) === normalized(puzzle.solution.replace('i < 5','i <= 4'))) return {ok:true,message:puzzle.explanation,output:puzzle.output};
  return {ok:false,message: normalized(code) === normalized(puzzle.code) ? 'The original bug is still there. Look carefully at the code.' : 'Not quite. Check the small error and keep the rest of the program unchanged.'};
}
