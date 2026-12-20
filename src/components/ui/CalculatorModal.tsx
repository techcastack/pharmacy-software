import { useEffect, useState } from 'react';
import { Delete } from 'lucide-react';
import { Modal } from './Modal';

type Operator = '+' | '-' | '*' | '/' | null;

export function CalculatorModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const [display, setDisplay] = useState('0');
  const [prevValue, setPrevValue] = useState<number | null>(null);
  const [operator, setOperator] = useState<Operator>(null);
  const [waitingForOperand, setWaitingForOperand] = useState(false);
  const [expression, setExpression] = useState('');
  const [memory, setMemory] = useState<number | null>(null);

  const formatNum = (n: number) => {
    if (!Number.isFinite(n)) return 'Error';
    const rounded = Math.round(n * 1e10) / 1e10;
    return String(rounded);
  };

  const opSymbol = (op: Operator) => {
    if (op === '+') return '+';
    if (op === '-') return '−';
    if (op === '*') return '×';
    if (op === '/') return '÷';
    return '';
  };

  const calculate = (a: number, b: number, op: Operator): number => {
    if (op === '+') return a + b;
    if (op === '-') return a - b;
    if (op === '*') return a * b;
    if (op === '/') return b === 0 ? NaN : a / b;
    return b;
  };

  const inputDigit = (digit: string) => {
    if (display === 'Error') {
      setDisplay(digit);
      setWaitingForOperand(false);
      return;
    }
    if (waitingForOperand) {
      setDisplay(digit);
      setWaitingForOperand(false);
    } else {
      setDisplay(display === '0' ? digit : display + digit);
    }
  };

  const inputDot = () => {
    if (waitingForOperand || display === 'Error') {
      setDisplay('0.');
      setWaitingForOperand(false);
      return;
    }
    if (!display.includes('.')) {
      setDisplay(display + '.');
    }
  };

  const clearAll = () => {
    setDisplay('0');
    setPrevValue(null);
    setOperator(null);
    setWaitingForOperand(false);
    setExpression('');
  };

  const clearEntry = () => {
    setDisplay('0');
    setWaitingForOperand(false);
  };

  const backspace = () => {
    if (waitingForOperand || display === 'Error') return;
    if (display.length <= 1 || (display.length === 2 && display.startsWith('-'))) {
      setDisplay('0');
    } else {
      setDisplay(display.slice(0, -1));
    }
  };

  const toggleSign = () => {
    if (display === '0' || display === 'Error') return;
    setDisplay(display.startsWith('-') ? display.slice(1) : '-' + display);
  };

  const handleOperator = (nextOp: Operator) => {
    const current = parseFloat(display);
    if (Number.isNaN(current)) return;

    if (prevValue === null) {
      setPrevValue(current);
      setExpression(`${formatNum(current)} ${opSymbol(nextOp)}`);
    } else if (operator && !waitingForOperand) {
      const result = calculate(prevValue, current, operator);
      const formatted = formatNum(result);
      setDisplay(formatted);
      setPrevValue(Number.isFinite(result) ? result : null);
      setExpression(`${formatted} ${opSymbol(nextOp)}`);
    } else {
      setExpression(`${formatNum(prevValue)} ${opSymbol(nextOp)}`);
    }

    setOperator(nextOp);
    setWaitingForOperand(true);
  };

  const handleEquals = () => {
    const current = parseFloat(display);
    if (operator && prevValue !== null && !Number.isNaN(current)) {
      const result = calculate(prevValue, current, operator);
      setExpression(`${formatNum(prevValue)} ${opSymbol(operator)} ${formatNum(current)} =`);
      setDisplay(formatNum(result));
      setPrevValue(null);
      setOperator(null);
      setWaitingForOperand(true);
    }
  };

  const handlePercent = () => {
    const current = parseFloat(display);
    if (Number.isNaN(current)) return;
    const val = prevValue !== null && operator ? (prevValue * current) / 100 : current / 100;
    setDisplay(formatNum(val));
    setWaitingForOperand(true);
  };

  const handleReciprocal = () => {
    const current = parseFloat(display);
    if (Number.isNaN(current) || current === 0) {
      setDisplay('Error');
      return;
    }
    setExpression(`1/(${formatNum(current)})`);
    setDisplay(formatNum(1 / current));
    setWaitingForOperand(true);
  };

  const handleSquare = () => {
    const current = parseFloat(display);
    if (Number.isNaN(current)) return;
    setExpression(`sqr(${formatNum(current)})`);
    setDisplay(formatNum(current * current));
    setWaitingForOperand(true);
  };

  const handleSqrt = () => {
    const current = parseFloat(display);
    if (Number.isNaN(current) || current < 0) {
      setDisplay('Error');
      return;
    }
    setExpression(`√(${formatNum(current)})`);
    setDisplay(formatNum(Math.sqrt(current)));
    setWaitingForOperand(true);
  };

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key >= '0' && e.key <= '9') {
        e.preventDefault();
        inputDigit(e.key);
      } else if (e.key === '.') {
        e.preventDefault();
        inputDot();
      } else if (e.key === '+' || e.key === '-' || e.key === '*' || e.key === '/') {
        e.preventDefault();
        handleOperator(e.key as Operator);
      } else if (e.key === '%') {
        e.preventDefault();
        handlePercent();
      } else if (e.key === 'Enter' || e.key === '=') {
        e.preventDefault();
        handleEquals();
      } else if (e.key === 'Backspace') {
        e.preventDefault();
        backspace();
      } else if (e.key === 'Delete') {
        e.preventDefault();
        clearEntry();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  const fnBtnClass =
    'flex h-12 items-center justify-center rounded-md bg-slate-200/80 text-sm font-medium text-slate-800 transition hover:bg-slate-300/80 active:scale-[0.98] dark:bg-zinc-800 dark:text-zinc-100 dark:hover:bg-zinc-700 cursor-pointer select-none';
  const numBtnClass =
    'flex h-12 items-center justify-center rounded-md bg-white text-base font-semibold text-slate-900 shadow-2xs transition hover:bg-slate-100 active:scale-[0.98] dark:bg-zinc-700/90 dark:text-white dark:hover:bg-zinc-600 cursor-pointer select-none';
  const memBtnClass =
    'flex-1 rounded py-1.5 text-[11px] font-semibold text-slate-600 transition hover:bg-slate-200/70 disabled:opacity-40 disabled:pointer-events-none dark:text-zinc-300 dark:hover:bg-zinc-800 cursor-pointer';

  return (
    <Modal open={open} onClose={onClose} title="Standard Calculator">
      <div className="mx-auto w-full max-w-[340px] rounded-xl bg-slate-100 p-3 dark:bg-zinc-900">
        {/* Display */}
        <div className="mb-2 flex flex-col items-end justify-end px-2 py-2">
          <div className="min-h-[18px] text-xs font-medium text-slate-500 dark:text-zinc-400">
            {expression}
          </div>
          <div className="w-full truncate text-right text-4xl font-semibold tracking-tight text-slate-900 dark:text-white">
            {display}
          </div>
        </div>

        {/* Memory Row */}
        <div className="mb-2 flex items-center gap-1">
          <button
            type="button"
            disabled={memory === null}
            onClick={() => setMemory(null)}
            className={memBtnClass}
          >
            MC
          </button>
          <button
            type="button"
            disabled={memory === null}
            onClick={() => {
              if (memory !== null) {
                setDisplay(formatNum(memory));
                setWaitingForOperand(true);
              }
            }}
            className={memBtnClass}
          >
            MR
          </button>
          <button
            type="button"
            onClick={() => {
              const v = parseFloat(display);
              if (!Number.isNaN(v)) setMemory((m) => (m ?? 0) + v);
            }}
            className={memBtnClass}
          >
            M+
          </button>
          <button
            type="button"
            onClick={() => {
              const v = parseFloat(display);
              if (!Number.isNaN(v)) setMemory((m) => (m ?? 0) - v);
            }}
            className={memBtnClass}
          >
            M−
          </button>
          <button
            type="button"
            onClick={() => {
              const v = parseFloat(display);
              if (!Number.isNaN(v)) setMemory(v);
            }}
            className={memBtnClass}
          >
            MS
          </button>
        </div>

        {/* Keypad Grid */}
        <div className="grid grid-cols-4 gap-1.5">
          <button type="button" onClick={handlePercent} className={fnBtnClass}>%</button>
          <button type="button" onClick={clearEntry} className={fnBtnClass}>CE</button>
          <button type="button" onClick={clearAll} className={fnBtnClass}>C</button>
          <button type="button" onClick={backspace} className={fnBtnClass} aria-label="Backspace">
            <Delete className="h-4 w-4" />
          </button>

          <button type="button" onClick={handleReciprocal} className={fnBtnClass}>
            <span className="italic">1/x</span>
          </button>
          <button type="button" onClick={handleSquare} className={fnBtnClass}>
            <span className="italic">x²</span>
          </button>
          <button type="button" onClick={handleSqrt} className={fnBtnClass}>
            <span className="italic">²√x</span>
          </button>
          <button type="button" onClick={() => handleOperator('/')} className={fnBtnClass}>÷</button>

          <button type="button" onClick={() => inputDigit('7')} className={numBtnClass}>7</button>
          <button type="button" onClick={() => inputDigit('8')} className={numBtnClass}>8</button>
          <button type="button" onClick={() => inputDigit('9')} className={numBtnClass}>9</button>
          <button type="button" onClick={() => handleOperator('*')} className={fnBtnClass}>×</button>

          <button type="button" onClick={() => inputDigit('4')} className={numBtnClass}>4</button>
          <button type="button" onClick={() => inputDigit('5')} className={numBtnClass}>5</button>
          <button type="button" onClick={() => inputDigit('6')} className={numBtnClass}>6</button>
          <button type="button" onClick={() => handleOperator('-')} className={fnBtnClass}>−</button>

          <button type="button" onClick={() => inputDigit('1')} className={numBtnClass}>1</button>
          <button type="button" onClick={() => inputDigit('2')} className={numBtnClass}>2</button>
          <button type="button" onClick={() => inputDigit('3')} className={numBtnClass}>3</button>
          <button type="button" onClick={() => handleOperator('+')} className={fnBtnClass}>+</button>

          <button type="button" onClick={toggleSign} className={numBtnClass}>+/−</button>
          <button type="button" onClick={() => inputDigit('0')} className={numBtnClass}>0</button>
          <button type="button" onClick={inputDot} className={numBtnClass}>.</button>
          <button
            type="button"
            onClick={handleEquals}
            className="flex h-12 items-center justify-center rounded-md bg-teal-600 text-lg font-bold text-white transition hover:bg-teal-500 active:scale-[0.98] cursor-pointer select-none"
          >
            =
          </button>
        </div>
      </div>
    </Modal>
  );
}
