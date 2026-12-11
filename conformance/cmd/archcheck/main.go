// Command archcheck enforces the architecture contract
// (conformance/architecture.json) over the core workspace without `go test`.
//
//	go run ./conformance/cmd/archcheck [-root DIR] [-contract FILE] [-format text|json] [-cache FILE] [-repeat N]
//
// Exit codes: 0 clean, 1 blocking findings, 2 usage/contract/I/O error.
package main

import (
	"flag"
	"fmt"
	"io"
	"os"
	"path/filepath"
	"runtime"
	"sort"
	"time"

	"github.com/krewire/krewire/conformance/archcheck"
)

func main() { os.Exit(run(os.Args[1:], os.Stdout, os.Stderr)) }

func run(args []string, stdout, stderr io.Writer) int {
	fs := flag.NewFlagSet("archcheck", flag.ContinueOnError)
	fs.SetOutput(stderr)
	root := fs.String("root", "", "core repository root (default: nearest directory with go.work)")
	contract := fs.String("contract", "", "contract file (default: <root>/"+archcheck.DefaultContractPath+")")
	format := fs.String("format", "text", "output format: text or json")
	cache := fs.String("cache", "", "incremental cache file (empty: full scan)")
	repeat := fs.Int("repeat", 0, "measure N scans and print p50/p95 latency and allocations instead of findings")
	if err := fs.Parse(args); err != nil {
		return archcheck.ExitError
	}
	if *format != "text" && *format != "json" {
		fmt.Fprintf(stderr, "archcheck: unknown -format %q\n", *format)
		return archcheck.ExitError
	}
	if *root == "" {
		r, err := findRoot()
		if err != nil {
			fmt.Fprintln(stderr, "archcheck:", err)
			return archcheck.ExitError
		}
		*root = r
	}
	if *contract == "" {
		*contract = filepath.Join(*root, archcheck.DefaultContractPath)
	}
	c, err := archcheck.LoadContract(*contract)
	if err != nil {
		fmt.Fprintln(stderr, err)
		return archcheck.ExitError
	}
	if *repeat > 0 {
		return measure(c, *root, *cache, *repeat, stdout, stderr)
	}
	rep, err := c.Scan(*root, archcheck.Options{CachePath: *cache})
	if err != nil {
		fmt.Fprintln(stderr, "archcheck:", err)
		return archcheck.ExitError
	}
	if *format == "json" {
		err = rep.WriteJSON(stdout)
	} else {
		err = rep.WriteText(stdout)
	}
	if err != nil {
		return archcheck.ExitError
	}
	return rep.ExitCode()
}

func measure(c *archcheck.Contract, root, cache string, n int, stdout, stderr io.Writer) int {
	var d []time.Duration
	var ms runtime.MemStats
	runtime.ReadMemStats(&ms)
	m0 := ms.Mallocs
	for i := 0; i < n; i++ {
		start := time.Now()
		if _, err := c.Scan(root, archcheck.Options{CachePath: cache}); err != nil {
			fmt.Fprintln(stderr, "archcheck:", err)
			return archcheck.ExitError
		}
		d = append(d, time.Since(start))
	}
	runtime.ReadMemStats(&ms)
	sort.Slice(d, func(i, j int) bool { return d[i] < d[j] })
	pct := func(p float64) time.Duration { return d[min(len(d)-1, int(p*float64(len(d))))] }
	mode := "full"
	if cache != "" {
		mode = "incremental"
	}
	fmt.Fprintf(stdout, "archcheck %s scan: n=%d p50=%v p95=%v allocs/scan=%d go=%s %s/%s cpus=%d\n",
		mode, n, pct(0.50), pct(0.95), (ms.Mallocs-m0)/uint64(n), runtime.Version(), runtime.GOOS, runtime.GOARCH, runtime.NumCPU())
	return archcheck.ExitClean
}

func findRoot() (string, error) {
	dir, err := os.Getwd()
	if err != nil {
		return "", err
	}
	for {
		if _, err := os.Stat(filepath.Join(dir, "go.work")); err == nil {
			return dir, nil
		}
		parent := filepath.Dir(dir)
		if parent == dir {
			return "", fmt.Errorf("no go.work above the working directory; pass -root")
		}
		dir = parent
	}
}
