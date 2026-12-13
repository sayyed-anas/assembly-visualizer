import React, { useState as state, useEffect as effect, useRef } from "react";
import { createRoot } from "react-dom/client";
import {
  Cpu,
  BookOpen,
  Play,
  Pause,
  StepForward,
  StepBack,
  RotateCcw,
  CodeXml,
  Activity,
  History,
  ChevronDown,
  X,
  Download,
  Upload,
} from "lucide-react";
const samples = {
  "Sum of numbers": `; Sum the numbers from 1 to 5
MOV   R0, 5       ; Counter
MOV   R1, 0       ; Accumulator

loop:
  ADD   R1, R0    ; Add counter
  DEC   R0        ; Decrement
  JNZ   loop      ; Repeat until zero

STORE R1, [0x10]  ; Save result
HLT               ; Stop`,
  Factorial: `; Calculate 5!
MOV R0, 5
MOV R1, 1
again:
  MUL R1, R0
  DEC R0
  JNZ again
STORE R1, [0x20]
HLT`,
  "Memory transfer": `MOV R2, 42
STORE R2, [0x10]
LOAD R3, [0x10]
XOR R3, 255
STORE R3, [0x11]
HLT`,
  "Compare and branch": `MOV R0, 8
CMP R0, 8
JZ equal
MOV R1, 0
JMP done
equal:
MOV R1, 1
done:
HLT`,
  "Blank program": "",
};
const hex = (n) => "0x" + n.toString(16).toUpperCase().padStart(2, "0");
function App() {
  const [code, setCode] = state(localStorage.flux ?? Object.values(samples)[0]),
    [trace, T] = state([]),
    [n, N] = state(0),
    [run, R] = state(false),
    [speed, S] = state(1),
    [tab, B] = state("Registers"),
    [page, P] = state(0),
    [error, E] = state(""),
    [guide, G] = state(false),
    [base, D] = state(false);
  const editor = useRef(),
    overlay = useRef(),
    file = useRef();
  const lines = code.split("\n"),
    done = n === trace.length && n > 0,
    frame = trace[n - 1],
    preview = frame || trace[0];
  const [line, pc, next, op, a, b, x, y, result, regs, z, addr] = frame || [
    0,
    0,
    0,
    "",
    "",
    "",
    0,
    0,
    "",
    Array(8).fill(0),
    0,
    -1,
  ];
  const active = Number(error.match(/^Line (\d+)/)?.[1]) || preview?.[0];
  const mem = {};
  for (let i = 0; i < n; i++) {
    let f = trace[i];
    if (f[3] === "STORE") mem[f[11]] = f[6];
  }
  function edit(v) {
    R(false);
    N(0);
    T([]);
    E("");
    setCode(v);
    localStorage.flux = v;
  }
  effect(() => {
    let alive = true;
    const timer = setTimeout(async () => {
      try {
        const res = await fetch("/trace", { method: "POST", body: code }),
          s = await res.text();
        if (alive) {
          if (res.ok) T(JSON.parse(s));
          else E(s);
        }
      } catch {
        if (alive) E("Cannot reach Java. Restart Flux and refresh.");
      }
    }, 180);
    return () => {
      alive = false;
      clearTimeout(timer);
    };
  }, [code]);
  effect(() => {
    if (!run) return;
    if (done) {
      R(false);
      return;
    }
    let id = setTimeout(() => N(n + 1), 750 / speed);
    return () => clearTimeout(id);
  }, [run, n, speed]);
  effect(() => {
    if (addr >= 0) P(Math.floor(addr / 16));
    if (active && document.activeElement !== editor.current) {
      const e = editor.current,
        t = (active - 1) * 28;
      if (t < e.scrollTop || t + 50 > e.scrollTop + e.clientHeight)
        e.scrollTop = Math.max(0, t - 70);
    }
  }, [active, n]);
  function seek(v) {
    R(false);
    N(v);
  }
  const name =
    Object.keys(samples).find((k) => samples[k] === code) || "Custom program";
  const limited = done && !frame[12],
    fmt = (v) => (base ? hex(v) : v);
  const input =
    op === "LOAD"
      ? b
      : op === "MOV"
        ? b
        : op.startsWith("J")
          ? "Z = " + z
          : op === "HLT"
            ? "—"
            : a + " = " + x;
  const second =
    op === "STORE"
      ? b
      : op === "INC" || op === "DEC"
        ? "1"
        : op === "LOAD" || op === "MOV"
          ? "Value " + y
          : b
            ? b + (b.startsWith("R") ? " = " + y : "")
            : "—";
  return (
    <>
      <header>
        <strong>
          <Cpu />
          Flux
        </strong>
        <span>Assembly Visualizer</span>
        <button onClick={() => G(true)}>
          <BookOpen />
          Instruction guide
        </button>
      </header>
      <main>
        <nav>
          <div className="select">
            <CodeXml />
            {name}
            <ChevronDown />
            <select
              aria-label="Examples"
              value={name}
              onChange={(e) => edit(samples[e.target.value])}
            >
              {name === "Custom program" && <option disabled>{name}</option>}
              {Object.keys(samples).map((k) => (
                <option key={k}>{k}</option>
              ))}
            </select>
          </div>
          <div className="actions">
            <button title="Reset" onClick={() => seek(0)}>
              <RotateCcw />
            </button>
            <button disabled={!n} title="Step back" onClick={() => seek(n - 1)}>
              <StepBack />
            </button>
            <button
              disabled={!trace.length || done}
              onClick={() => seek(n + 1)}
            >
              <StepForward />
              Step
            </button>
            <button
              className="primary"
              disabled={!trace.length}
              onClick={() => {
                if (done) N(0);
                R(!run);
              }}
            >
              {run ? <Pause /> : <Play />}
              {run ? "Pause" : done ? "Replay" : "Run"}
            </button>
            <div className="select">
              {speed}×<ChevronDown />
              <select
                aria-label="Speed"
                value={speed}
                onChange={(e) => S(+e.target.value)}
              >
                {[0.5, 1, 2, 4, 8].map((v) => (
                  <option key={v} value={v}>
                    {v}×
                  </option>
                ))}
              </select>
            </div>
          </div>
        </nav>
        <div className="grid">
          <section className="source">
            <h3>
              <CodeXml />
              Source code
              <small>{name.toLowerCase().replaceAll(" ", "_")}.asm</small>
              <button title="Import" onClick={() => file.current.click()}>
                <Upload />
              </button>
              <input
                hidden
                type="file"
                ref={file}
                onChange={async (e) => {
                  let f = e.target.files[0];
                  if (f) edit(await f.text());
                  file.current.value = "";
                }}
              />
              <a
                title="Download"
                download="program.asm"
                href={
                  "data:text/plain;charset=utf-8," + encodeURIComponent(code)
                }
              >
                <Download />
              </a>
            </h3>
            <div className="editor">
              <div ref={overlay}>
                {lines.map((l, i) => (
                  <div key={i} className={active === i + 1 ? "active" : ""}>
                    <i>{i + 1}</i>
                    {l
                      .split(
                        /(;.*|\b(?:0x[\da-f]+|\d+|R\d+|MOV|ADD|SUB|MUL|AND|OR|XOR|INC|DEC|LOAD|STORE|CMP|JZ|JNZ|JMP|HLT)\b|\w+:)/gi,
                      )
                      .map((w, j) => (
                        <span
                          key={j}
                          className={
                            j % 2
                              ? w.startsWith(";")
                                ? "comment"
                                : /^R/i.test(w) && !w.endsWith(":")
                                  ? "reg"
                                  : /^\d/.test(w)
                                    ? "num"
                                    : "keyword"
                              : ""
                          }
                        >
                          {w}
                        </span>
                      ))}
                  </div>
                ))}
              </div>
              <textarea
                aria-label="Assembly code"
                spellCheck={false}
                wrap="off"
                ref={editor}
                value={code}
                onScroll={(e) => {
                  overlay.current.scrollTop = e.target.scrollTop;
                  overlay.current.scrollLeft = e.target.scrollLeft;
                }}
                onChange={(e) => edit(e.target.value)}
              />
            </div>
            <footer className={error || limited ? "bad" : ""}>
              {error ||
                (limited ? (
                  "Stopped at 5,000 steps. Check your loop."
                ) : (
                  <>
                    <em>
                      ●{" "}
                      {run && !done
                        ? "Running"
                        : done
                          ? "Finished"
                          : n
                            ? "Paused"
                            : "Ready"}
                    </em>{" "}
                    {lines.length} lines <span>8-bit CPU</span>
                  </>
                ))}
            </footer>
          </section>
          <div className="right">
            <section>
              <h3>
                <Activity />
                Instruction flow<small>{active ? "Line " + active : "—"}</small>
              </h3>
              <div className={"flow " + (n ? "live" : "")} key={n}>
                <svg viewBox="0 0 500 140" preserveAspectRatio="none">
                  <path d="M100 38 H160 Q175 38 175 53 V60 H220 M100 102 H160 Q175 102 175 87 V80 H220 M280 70 H400" />
                </svg>
                <div>
                  <label>Input A</label>
                  {frame ? input : "—"}
                </div>
                <div>
                  <label>Input B</label>
                  {frame ? second : "—"}
                </div>
                <b>{preview?.[3] || "CPU"}</b>
                <div>
                  <label>Result</label>
                  {result || "—"}
                </div>
              </div>
              <footer>
                PC <strong>{hex(next)}</strong> Zero flag <strong>{z}</strong>
                <span>{n} instructions</span>
              </footer>
            </section>
            <section>
              <h3>
                {["Registers", "Memory"].map((t) => (
                  <button
                    key={t}
                    className={tab === t ? "chosen" : ""}
                    onClick={() => B(t)}
                  >
                    {t}
                  </button>
                ))}
                <button className="base" onClick={() => D(!base)}>
                  {base ? "HEX" : "DEC"} ⇄
                </button>
              </h3>
              {tab === "Registers" ? (
                <article>
                  {regs.map((v, i) => (
                    <div
                      key={i}
                      className={
                        result.startsWith("R" + i + " ") ? "changed" : ""
                      }
                    >
                      <label>R{i}</label>
                      {fmt(v)}
                    </div>
                  ))}
                </article>
              ) : (
                <>
                  <div className="paging">
                    <button disabled={!page} onClick={() => P(page - 1)}>
                      ‹
                    </button>
                    {hex(page * 16)} – {hex(page * 16 + 15)}
                    <button disabled={page === 63} onClick={() => P(page + 1)}>
                      ›
                    </button>
                  </div>
                  <article className="ram">
                    {Array.from({ length: 16 }, (_, i) => page * 16 + i).map(
                      (i) => (
                        <div
                          key={i}
                          title={hex(i)}
                          className={addr === i ? "changed" : ""}
                        >
                          {fmt(mem[i] || 0)}
                        </div>
                      ),
                    )}
                  </article>
                </>
              )}
            </section>
          </div>
        </div>
        <section className="log">
          <h3>
            <History />
            Execution history<small>Last 250 · newest first</small>
          </h3>
          {!n ? (
            <p>
              Run or step through your program to see each instruction here.
            </p>
          ) : (
            trace
              .slice(Math.max(0, n - 250), n)
              .reverse()
              .map((f, j) => (
                <button key={n - j} onClick={() => seek(n - j)}>
                  <label>#{n - j}</label> L{f[0]}{" "}
                  <code>{[f[3], f[4], f[5]].join(" ")}</code>
                  <em>{f[8]}</em>PC {hex(f[2])}
                </button>
              ))
          )}
        </section>
      </main>
      {guide && (
        <dialog open>
          <button onClick={() => G(false)}>
            <X />
          </button>
          <h2>Flux instruction guide</h2>Eight registers R0–R7 hold 0–255.
          Arithmetic wraps at 256. Use decimal or hexadecimal literals. PC
          counts instructions from zero. Labels and comments take no steps.
          {[
            "MOV R0, 5|Copy a value or register",
            "ADD SUB MUL|Example ADD R0, R1 writes to R0",
            "AND OR XOR|Bitwise operations, e.g. AND R0, 15",
            "INC R0 / DEC R0|Add or subtract one",
            "CMP R0, 5|Set Z to 1 if equal, otherwise 0",
            "JMP loop|Jump to the label loop:",
            "JZ loop / JNZ loop|Jump if Z is 1 / 0",
            "STORE R0, [16]|Write a byte to address 16",
            "LOAD R0, [16]|Read a byte from address 16",
            "HLT|End execution",
          ].map((s) => (
            <p key={s}>
              <code>{s.split("|")[0]}</code> {s.split("|")[1]}
            </p>
          ))}
          Arithmetic and bitwise operations set Z when the result is zero and
          clear it otherwise. Memory addresses range from 0 to 1023. Use ; for
          comments.
        </dialog>
      )}
    </>
  );
}
createRoot(document.getElementById("root")).render(<App />);
