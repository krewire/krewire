package sandbox

import (
	"context"
	"errors"
	"fmt"
	"os"
	"path/filepath"
	"strings"
	"testing"
	"time"
)

// The test binary doubles as the child program: SANDBOX_HELPER selects a
// behaviour. Run passes it explicitly through Spec.Env, so the helper also
// proves that explicit injection works.
func TestMain(m *testing.M) {
	if mode := os.Getenv("SANDBOX_HELPER"); mode != "" {
		helper(mode)
		return
	}
	os.Exit(m.Run())
}

func helper(mode string) {
	switch mode {
	case "env":
		for _, kv := range os.Environ() {
			fmt.Println(kv)
		}
	case "sleep":
		time.Sleep(time.Minute)
	case "flood":
		chunk := strings.Repeat("x", 1024)
		for i := 0; i < 1024; i++ {
			fmt.Print(chunk)
		}
	case "exit3":
		os.Exit(3)
	case "pwd":
		wd, _ := os.Getwd()
		fmt.Print(wd)
	case "spawn":
		spawnGrandchild()
	}
}

func spec(t *testing.T, mode string) Spec {
	t.Helper()
	root, err := filepath.EvalSymlinks(t.TempDir())
	if err != nil {
		t.Fatal(err)
	}
	return Spec{Argv: []string{os.Args[0]}, Root: root, Env: map[string]string{"SANDBOX_HELPER": mode},
		Timeout: 20 * time.Second, KillGrace: 200 * time.Millisecond}
}

func TestInheritedSentinelIsNotPassed(t *testing.T) {
	s := spec(t, "env")
	s.ParentEnv = append(os.Environ(), "KREW_SENTINEL=leak-me-1234", "MY_API_TOKEN=tok-5678", "HOME=/home/x")
	s.Env["EXPLICIT_VALUE"] = "declared"
	r := Run(context.Background(), s)
	if r.Reason != ReasonExited || r.ExitCode != 0 {
		t.Fatalf("run: %+v", r)
	}
	for _, leak := range []string{"leak-me-1234", "tok-5678", "KREW_SENTINEL"} {
		if strings.Contains(r.Output, leak) {
			t.Errorf("child saw %q", leak)
		}
	}
	for _, want := range []string{"EXPLICIT_VALUE=declared", "HOME=/home/x", "PATH="} {
		if !strings.Contains(r.Output, want) {
			t.Errorf("child env lacks %q", want)
		}
	}
}

func TestExplicitSecretLikeOverrideRejected(t *testing.T) {
	s := spec(t, "env")
	s.Env["DB_PASSWORD"] = "x"
	if r := Run(context.Background(), s); r.Reason != ReasonStartError || !errors.Is(r.Err, ErrInvalidSpec) {
		t.Fatalf("secret-like override accepted: %+v", r)
	}
}

func TestTimeoutAndCancellation(t *testing.T) {
	s := spec(t, "sleep")
	s.Timeout = 300 * time.Millisecond
	start := time.Now()
	if r := Run(context.Background(), s); r.Reason != ReasonTimeout || r.ExitCode != -1 {
		t.Fatalf("timeout: %+v", r)
	}
	ctx, cancel := context.WithCancel(context.Background())
	time.AfterFunc(200*time.Millisecond, cancel)
	if r := Run(ctx, spec(t, "sleep")); r.Reason != ReasonCancelled {
		t.Fatalf("cancel: %+v", r)
	}
	if d := time.Since(start); d > 10*time.Second {
		t.Fatalf("termination took %v", d)
	}
}

func TestExitCodeAndOutputBound(t *testing.T) {
	if r := Run(context.Background(), spec(t, "exit3")); r.Reason != ReasonExited || r.ExitCode != 3 {
		t.Fatalf("exit: %+v", r)
	}
	s := spec(t, "flood")
	s.MaxOutput = 1000
	r := Run(context.Background(), s)
	if len(r.Output) != 1000 || !r.Truncated || r.Bytes != 1<<20 {
		t.Fatalf("bound: len=%d truncated=%v bytes=%d", len(r.Output), r.Truncated, r.Bytes)
	}
}

func TestWorkingDirectoryIsConfined(t *testing.T) {
	s := spec(t, "pwd")
	if err := os.Mkdir(filepath.Join(s.Root, "sub"), 0o755); err != nil {
		t.Fatal(err)
	}
	s.Dir = "sub"
	if r := Run(context.Background(), s); r.Output != filepath.Join(s.Root, "sub") {
		t.Fatalf("pwd: %+v", r)
	}
	for _, dir := range []string{"..", "../..", "/", "missing", "sub/../../x"} {
		s.Dir = dir
		if r := Run(context.Background(), s); r.Reason != ReasonStartError || !errors.Is(r.Err, ErrInvalidSpec) {
			t.Errorf("dir %q accepted: %+v", dir, r)
		}
	}
	s.Root = ""
	if r := Run(context.Background(), s); r.Reason != ReasonStartError {
		t.Errorf("empty root accepted")
	}
}

func TestArgvIsNotShellInterpreted(t *testing.T) {
	s := spec(t, "")
	s.Argv = []string{"echo hi; touch pwned"}
	if r := Run(context.Background(), s); r.Reason != ReasonStartError {
		t.Fatalf("shell string executed: %+v", r)
	}
	if _, err := os.Stat(filepath.Join(s.Root, "pwned")); !os.IsNotExist(err) {
		t.Fatal("shell interpretation happened")
	}
	if r := Run(context.Background(), Spec{Root: s.Root}); !errors.Is(r.Err, ErrInvalidSpec) {
		t.Fatalf("empty argv: %+v", r)
	}
}

func TestRepeatedStartStop(t *testing.T) {
	for i := 0; i < 10; i++ {
		ctx, cancel := context.WithCancel(context.Background())
		time.AfterFunc(20*time.Millisecond, cancel)
		if r := Run(ctx, spec(t, "sleep")); r.Reason != ReasonCancelled {
			t.Fatalf("iteration %d: %+v", i, r)
		}
	}
}
