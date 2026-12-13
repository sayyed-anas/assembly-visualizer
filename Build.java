import javax.tools.ToolProvider;
import java.nio.file.*;
import java.util.jar.*;
public class Build{
 public static void main(String[] args)throws Exception{
  Files.createDirectories(Path.of("build"));
  if(ToolProvider.getSystemJavaCompiler().run(null,null,null,"-encoding","UTF-8","-d","build","Flux.java")!=0)System.exit(1);
  var m=new Manifest();
  m.getMainAttributes().putValue("Manifest-Version","1.0");
  m.getMainAttributes().putValue("Main-Class","Flux");
  try(var jar=new JarOutputStream(Files.newOutputStream(Path.of("Flux.jar")),m)){
   for(var p:Files.list(Path.of("build")).toList()){
    jar.putNextEntry(new JarEntry(p.getFileName().toString()));
    Files.copy(p,jar);jar.closeEntry();
   }
  }
 }
}
