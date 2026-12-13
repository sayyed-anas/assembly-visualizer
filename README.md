# Flux assembly visualizer

Use Java 21 or newer. Extract the ZIP. On Windows double-click Start.bat or run
`java -jar Flux.jar` from this directory and open http://127.0.0.1:8080.
Keep the terminal open. Ctrl+C stops the local server.

Choose Sum of numbers. Click Step twice to initialize R0 and R1.
Step once more to see ADD write 5 to R1. Run to completion, then open
Memory. Address 0x10 contains 15. Click history entries to rewind.
The highlighted line is the last instruction executed, or the first
instruction before execution. PC indicates the next instruction index.
Use the guide for all 16 instructions. This educational architecture uses
8-bit unsigned data and separate program storage. It does not execute native binaries.
The current editor text is saved locally. Download edits before switching samples.

## Development

Use JDK 21 and Node.js 22 or newer. Run npm ci, npm run build, then npm start.
Flux.java validates the entire program and returns an execution trace over POST /trace.
app.jsx plays back the trace. Limits are 16 KiB of source, 5000 steps and
250 visible history entries. Step back can traverse the full trace.
To run browser tests while the server is running, set CHROME to the path
of your Chromium executable and run node test.mjs.
