import com.sun.net.httpserver.*;
import java.net.*;
import java.nio.charset.StandardCharsets;
import java.util.*;

public class Flux {
    static int number(String s) {
        return s.startsWith("0X") ? Integer.parseInt(s.substring(2), 16) : Integer.parseInt(s);
    }

    record Ins(int line, String op, String a, String b) {
    }

    static String simulate(String source) {
        Map<String, Integer> labels = new HashMap<>();
        List<Ins> program = new ArrayList<>();
        int line = 0;
        for (String raw : source.split("\\R")) {
            line++;
            String s = raw.split(";", 2)[0].trim().toUpperCase(Locale.ROOT);
            if (s.contains(":")) {
                String name = s.substring(0, s.indexOf(':')).trim();
                if (!name.matches("[A-Z_]\\w*") || labels.put(name, program.size()) != null)
                    throw new IllegalArgumentException("Line " + line + " — invalid or duplicate label");
                s = s.substring(s.indexOf(':') + 1).trim();
            }
            if (s.isEmpty())
                continue;
            String[] p = s.split("\\s+", 2);
            String[] args = p.length == 1 ? new String[0] : p[1].split("\\s*,\\s*", -1);
            int count = switch (p[0]) {
                case "MOV", "ADD", "SUB", "MUL", "AND", "OR", "XOR", "CMP", "LOAD", "STORE" -> 2;
                case "INC", "DEC", "JMP", "JZ", "JNZ" -> 1;
                case "HLT" -> 0;
                default -> -1;
            };
            if (count != args.length)
                throw new IllegalArgumentException("Line " + line + " — check mnemonic and comma-separated operands");
            program.add(new Ins(line, p[0], count > 0 ? args[0] : "", count > 1 ? args[1] : ""));
        }
        if (program.isEmpty())
            throw new IllegalArgumentException("Enter an instruction first.");
        for (Ins i : program) {
            try {
                if (i.op.startsWith("J")) {
                    if (!labels.containsKey(i.a))
                        throw new Exception();
                } else if (!i.op.equals("HLT")) {
                    if (!i.a.matches("R[0-7]"))
                        throw new Exception();
                    if (i.op.equals("STORE") || i.op.equals("LOAD")) {
                        if (!i.b.matches("\\[(0X[0-9A-F]+|[0-9]+)\\]")
                                || number(i.b.substring(1, i.b.length() - 1)) >= 1024)
                            throw new Exception();
                    } else if (!Set.of("INC", "DEC").contains(i.op) && !i.b.matches("R[0-7]")) {
                        int n = number(i.b);
                        if (n < 0 || n > 255)
                            throw new Exception();
                    }
                }
            } catch (Exception e) {
                throw new IllegalArgumentException(
                        "Line " + i.line + " — invalid operand or unknown label. See instruction guide.");
            }
        }
        int[] r = new int[8], mem = new int[1024];
        int pc = 0, steps = 0;
        boolean zero = false;
        StringJoiner trace = new StringJoiner(",", "[", "]");
        while (pc < program.size() && steps++ < 5000) {
            int old = pc;
            Ins i = program.get(pc++);
            String op = i.op, a = i.a, b = i.b;
            int d = a.matches("R[0-7]") ? a.charAt(1) - 48 : 0, x = r[d], address = -1, y = 0;
            if (b.startsWith("[")) {
                address = number(b.substring(1, b.length() - 1));
                y = mem[address];
            } else if (!b.isEmpty())
                y = b.startsWith("R") ? r[b.charAt(1) - 48] : number(b);
            String result;
            if (op.startsWith("J")) {
                boolean take = op.equals("JMP") || (op.equals("JZ") == zero);
                if (take)
                    pc = labels.get(a);
                result = take ? "Jump to " + a : "Continue";
            } else if (op.equals("HLT")) {
                result = "Halted";
                pc = program.size();
            } else if (op.equals("STORE")) {
                mem[address] = x;
                result = b + " ← " + x;
            } else if (op.equals("CMP")) {
                zero = x == y;
                result = "Z ← " + (zero ? 1 : 0);
            } else {
                r[d] = 255 & switch (op) {
                    case "ADD" -> x + y;
                    case "SUB" -> x - y;
                    case "MUL" -> x * y;
                    case "INC" -> x + 1;
                    case "DEC" -> x - 1;
                    case "AND" -> x & y;
                    case "OR" -> x | y;
                    case "XOR" -> x ^ y;
                    default -> y;
                };
                if (!op.equals("MOV") && !op.equals("LOAD"))
                    zero = r[d] == 0;
                result = a + " ← " + r[d];
            }
            trace.add("[" + i.line + "," + old + "," + pc + ",\"" + op + "\",\"" + a + "\",\"" + b + "\"," + x + "," + y
                    + ",\"" + result + "\"," + Arrays.toString(r) + "," + (zero ? 1 : 0) + "," + address + ","
                    + (pc >= program.size()) + "]");
        }
        return trace.toString();
    }

    public static void main(String[] args) throws Exception {
        int port = Integer.parseInt(
                System.getenv().getOrDefault("PORT", "8080"));

        var server = HttpServer.create(
                new InetSocketAddress("0.0.0.0", port), 0);
        server.createContext("/", ex -> {
            int status = 200;
            String body;
            boolean api = ex.getRequestURI().getPath().equals("/trace");
            try {
                if (api) {
                    byte[] bytes = ex.getRequestBody().readNBytes(16385);
                    if (bytes.length > 16384)
                        throw new IllegalArgumentException("Maximum source size is 16 KB.");
                    body = simulate(new String(bytes, StandardCharsets.UTF_8));
                } else
                    body = new String(Flux.class.getResourceAsStream("/index.html").readAllBytes(),
                            StandardCharsets.UTF_8);
            } catch (IllegalArgumentException e) {
                body = e.getMessage();
                status = 400;
            }
            var data = body.getBytes(StandardCharsets.UTF_8);
            ex.getResponseHeaders().set("Content-Type", (api ? "text/plain" : "text/html") + "; charset=utf-8");
            ex.sendResponseHeaders(status, data.length);
            try (var out = ex.getResponseBody()) {
                out.write(data);
            }
        });
        server.start();
        System.out.println("Listening on 0.0.0.0:" + port);
    }
}
