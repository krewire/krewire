package handoff

import (
	"context"
	"errors"
	"os/exec"
	"sync"
	"time"
)

// DefaultGrace bounds how long a predecessor may drain before it is killed.
const DefaultGrace = 10 * time.Second

// Event reports one reload attempt to health monitoring hooks.
type Event struct {
	Generation int
	PID        int
	ReadyIn    time.Duration // successor start → ready
	Total      time.Duration // reload start → predecessor gone
	Fallback   bool          // stop-then-start (non-Unix)
	Err        error
}

// Stats aggregates reload outcomes (hot-reload success rate, #176).
type Stats struct {
	Reloads, Failures uint64
	LastReadyIn       time.Duration
	LastTotal         time.Duration
}

// SuccessRate returns successful reloads / attempts, or 1 with no attempts.
func (s Stats) SuccessRate() float64 {
	if s.Reloads+s.Failures == 0 {
		return 1
	}
	return float64(s.Reloads) / float64(s.Reloads+s.Failures)
}

// Runner owns listening sockets and swaps child processes without closing
// them (master-child shape; used by `krew dev`).
type Runner struct {
	Listeners []Listener
	Grace     time.Duration
	// OnEvent, if set, is called after every reload attempt.
	OnEvent func(Event)

	mu      sync.Mutex
	current *Child
	gen     int
	stats   Stats
}

// Current returns the serving child, or nil.
func (r *Runner) Current() *Child {
	r.mu.Lock()
	defer r.mu.Unlock()
	return r.current
}

// Stats returns a snapshot of reload counters.
func (r *Runner) Stats() Stats {
	r.mu.Lock()
	defer r.mu.Unlock()
	return r.stats
}

// Reload starts cmd as the successor and, once it is ready, stops the
// previous child. On failure the previous child keeps serving (HAND-3).
func (r *Runner) Reload(ctx context.Context, cmd *exec.Cmd) error {
	r.mu.Lock()
	defer r.mu.Unlock()
	grace := r.Grace
	if grace <= 0 {
		grace = DefaultGrace
	}
	begin := time.Now()
	ev := Event{Generation: r.gen + 1}
	child, err := Start(ctx, cmd, r.Listeners)
	if errors.Is(err, ErrUnsupported) {
		ev.Fallback = true
		if r.current != nil {
			r.current.Stop(grace)
		}
		if err = cmd.Start(); err == nil {
			child = watch(cmd)
		}
	}
	if err != nil {
		ev.Err = err
		r.stats.Failures++
		r.emit(ev)
		return err
	}
	old := r.current
	r.current, r.gen = child, r.gen+1
	ev.PID, ev.ReadyIn = cmd.Process.Pid, child.ReadyIn
	if old != nil && !ev.Fallback {
		old.Stop(grace)
	}
	ev.Total = time.Since(begin)
	r.stats.Reloads++
	r.stats.LastReadyIn, r.stats.LastTotal = ev.ReadyIn, ev.Total
	r.emit(ev)
	return nil
}

func (r *Runner) emit(ev Event) {
	if r.OnEvent != nil {
		r.OnEvent(ev)
	}
}

// Stop stops the current child and closes the runner's sockets.
func (r *Runner) Stop() {
	r.mu.Lock()
	defer r.mu.Unlock()
	if r.current != nil {
		grace := r.Grace
		if grace <= 0 {
			grace = DefaultGrace
		}
		r.current.Stop(grace)
		r.current = nil
	}
	closeAll(r.Listeners)
	r.Listeners = nil
}
