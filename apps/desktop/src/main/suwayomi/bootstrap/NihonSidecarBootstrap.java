package nihon.sidecar;

import java.io.BufferedReader;
import java.io.InputStreamReader;
import java.lang.reflect.InvocationTargetException;
import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.jar.JarFile;
import java.util.stream.Collectors;

/**
 * Original Nihon lifecycle adapter. The unmodified Suwayomi JAR stays on the
 * application classpath. System.exit runs the JVM's normal shutdown hooks on
 * Windows too, unlike TerminateProcess. A broken guardian stdin pipe also exits.
 */
public final class NihonSidecarBootstrap {
    private NihonSidecarBootstrap() {}

    public static void main(String[] args) throws Exception {
        if (args.length != 1) {
            throw new IllegalArgumentException("Expected the verified Suwayomi JAR path.");
        }

        Runtime.getRuntime().addShutdownHook(new Thread(new Runnable() {
            @Override
            public void run() {
                List<ProcessHandle> descendants = ProcessHandle.current().descendants()
                    .collect(Collectors.toList());
                for (ProcessHandle child : descendants) child.destroy();
                long deadline = System.nanoTime() + 2000000000L;
                while (System.nanoTime() < deadline) {
                    boolean alive = false;
                    for (ProcessHandle child : descendants) alive |= child.isAlive();
                    if (!alive) return;
                    try { Thread.sleep(20); }
                    catch (InterruptedException ignored) { break; }
                }
                for (ProcessHandle child : descendants) {
                    if (child.isAlive()) child.destroyForcibly();
                }
            }
        }, "nihon-descendant-cleanup"));

        Thread lifetime = new Thread(new Runnable() {
            @Override
            public void run() {
                try {
                    BufferedReader input = new BufferedReader(
                        new InputStreamReader(System.in, StandardCharsets.UTF_8)
                    );
                    String command;
                    while ((command = input.readLine()) != null) {
                        if ("stop".equals(command)) {
                            System.err.println("[Nihon] Graceful JVM shutdown requested.");
                            System.exit(0);
                        }
                    }
                    System.err.println("[Nihon] Guardian pipe closed; shutting down JVM.");
                    System.exit(0);
                } catch (Exception error) {
                    System.err.println("[Nihon] Guardian pipe failed; shutting down JVM.");
                    System.exit(0);
                }
            }
        }, "nihon-lifetime");
        lifetime.setDaemon(true);
        lifetime.start();

        String mainClass;
        try (JarFile jar = new JarFile(args[0])) {
            mainClass = jar.getManifest().getMainAttributes().getValue("Main-Class");
        }
        if (mainClass == null || mainClass.length() == 0) {
            throw new IllegalStateException("Suwayomi JAR has no Main-Class manifest entry.");
        }
        try {
            Class.forName(mainClass).getMethod("main", String[].class)
                .invoke(null, (Object) new String[0]);
        } catch (InvocationTargetException error) {
            error.getTargetException().printStackTrace(System.err);
            System.exit(1);
        }
    }
}
