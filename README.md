# Flux — Assembly Language Visualizer

Flux is an interactive 8-bit CPU emulator built with Java and React. Write a short assembly program, step through a loop, and watch each instruction change the registers, memory, and program counter.

Flux uses a custom educational instruction set. It does not run x86, 8086, ARM, or native machine code.

## Quick start

Install a **JDK 17 or 21** and **Node.js 22 with npm**. From the directory containing `package.json` and `Flux.java`, run the following commands.

```sh
npm ci
npm run build
npm start
```

Open [http://127.0.0.1:8080](http://127.0.0.1:8080). Press **Ctrl+C** in the terminal to stop the server.

The build bundles React into `Flux.jar`. After the first build, you can start the app with `java -jar Flux.jar`. Rebuild after editing the source.

## Try your first program

Choose **Sum of numbers** in the example menu or paste this program into the editor.

```asm
MOV R0, 5         ; Start the counter at 5
MOV R1, 0         ; Keep a running total

loop:
    ADD R1, R0
    DEC R0
    JNZ loop      ; Repeat while R0 is nonzero

STORE R1, [0x10]  ; Save the total at address 16
HLT
```

1. Click **Step** three times. The first addition puts 5 in R1.
2. Step twice more. R0 drops to 4 and `JNZ` jumps back to `ADD`.
3. Click **Run**. When execution finishes, open **Memory**. Address `0x10` holds **15**.
4. Click **Step back** twice to undo `HLT` and `STORE`. The memory cell returns to 0 while R1 still holds 15.

| Completed loop | R0 after DEC | R1 running total | Zero flag | JNZ |
| --- | ---: | ---: | ---: | --- |
| 1 | 4 | 5 | 0 | Jump |
| 2 | 3 | 9 | 0 | Jump |
| 3 | 2 | 12 | 0 | Jump |
| 4 | 1 | 14 | 0 | Jump |
| 5 | 0 | 15 | 1 | Continue to STORE |

## Exploring the visualizer

- **Editor** — Import or download an assembly file, see syntax highlighting, and locate errors by line number. Download your work before switching examples.
- **Instruction flow** — Follow the inputs and result of the current operation. The highlighted line shows the last instruction executed, or the first instruction before execution begins.
- **Playback** — Run, pause, replay, reset, or change speed from 0.5× to 8×.
- **Registers and memory** — Inspect values in decimal or hexadecimal. The memory viewer displays 16 addresses per page.
- **Execution history** — Select a recent instruction to restore its resulting state. The list shows the latest 250 steps.

## Processor model

| Component | Behavior |
| --- | --- |
| Registers | Eight unsigned 8-bit registers, R0–R7 |
| Data memory | 1,024 bytes, addressed from 0x000 to 0x3FF |
| Program counter | Zero-based index of the next instruction. Comments, blank lines, and labels consume no instruction slots. |
| Zero flag | Arithmetic and bitwise operations set Z to 1 for a zero result and 0 otherwise. CMP sets Z to 1 for equal operands and 0 otherwise. |
| Overflow | Results wrap modulo 256. Incrementing 255 produces 0. |
| Execution limits | 16 KiB of source and up to 5,000 executed instructions per trace |

## Instruction reference

Instructions are case-insensitive. Separate operands with a comma. Use decimal or hexadecimal literals, square brackets for memory addresses, and a semicolon for comments.

| Instruction | Example | Effect |
| --- | --- | --- |
| MOV | `MOV R0, 5` | Copy a byte or register into R0 |
| ADD | `ADD R0, R1` | Add R1 to R0 |
| SUB | `SUB R0, 2` | Subtract 2 from R0 |
| MUL | `MUL R0, 3` | Multiply R0 by 3 |
| INC | `INC R0` | Increase R0 by 1 |
| DEC | `DEC R0` | Decrease R0 by 1 |
| AND | `AND R0, 0x0F` | Keep the low four bits |
| OR | `OR R0, 1` | Set the lowest bit |
| XOR | `XOR R0, 0xFF` | Invert all eight bits |
| CMP | `CMP R0, 5` | Test equality without changing R0 |
| JMP | `JMP loop` | Jump unconditionally |
| JZ | `JZ done` | Jump when Z equals 1 |
| JNZ | `JNZ loop` | Jump when Z equals 0 |
| LOAD | `LOAD R0, [16]` | Read a byte from memory into R0 |
| STORE | `STORE R0, [16]` | Write R0 to memory |
| HLT | `HLT` | Stop execution |

## How it works

React sends the editor text to the Java server at `POST /trace` after an edit. The server validates the program, resolves labels, and simulates execution from a fresh state. React plays back the returned trace, so stepping backward requires no additional server request.

| File | Responsibility |
| --- | --- |
| `Flux.java` | HTTP server, parser, instruction execution, and trace generation |
| `app.jsx` and `style.css` | React editor, playback controls, and responsive layout |
| `bundle.mjs` | Bundles the frontend with esbuild |
| `Build.java` | Compiles Java and packages the frontend in the executable JAR |
| `test.mjs` | Browser checks using Playwright Core |
| `Dockerfile` | Builds and runs the application in a container |

## Docker and Render

To run locally with Docker, use the repository root as the build context.

```sh
docker build -t flux .
docker run --rm -p 127.0.0.1:8080:10000 flux
```

To deploy on [Render](https://render.com/docs/docker), create a **Web Service**, connect this repository, select **Docker**, and use `./Dockerfile` if the file is in the repository root. Choose the Free instance if available. The frontend and API share one service.

When the environment supplies `PORT`, Flux listens on all interfaces at that port. Without it, Flux defaults to `127.0.0.1:8080`. For a public deployment, use sample code only. The editor sends the program text to the server for simulation.

## Browser tests

Start Flux on port 8080. In a second terminal, set `CHROME` to your Chrome or Chromium executable and run `node test.mjs`. For example, in Windows PowerShell use the following commands if Chrome is installed in its default system location.

```powershell
$env:CHROME = "C:\Program Files\Google\Chrome\Application\chrome.exe"
node test.mjs
```

The tests cover stepping, completing the sum example, reversing a memory write, invalid register input, and page width at four screen sizes.

## Troubleshooting

- **Address already in use** — Open the local URL first. Another Flux instance may already be running. If so, use it or stop it from its original terminal before restarting.
- **Java compiler unavailable** — Run `java -version` and `javac -version`. Building requires a full JDK.
- **Changes do not appear** — Stop the server, run `npm run build`, and restart with `npm start`.
