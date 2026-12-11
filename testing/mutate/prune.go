package mutate

import "fmt"

// Pruning reasons. Each rule removes mutants whose outcome is already known
// or implied by another mutant, so evaluating them adds cost but no signal.
const (
	// PruneDeadCode: the mutant sits in a branch guarded by a constant
	// condition; the compiler eliminates it, so the mutant is equivalent.
	PruneDeadCode = "dead-code"
	// PruneIdentity: x+0 ≡ x-0 and x*1 ≡ x/1; the swap is equivalent.
	PruneIdentity = "algebraic-identity"
	// PruneSubsumed: the relational mutant is subsumed by the sufficient
	// ROR subset (Kaminski, Ammann & Offutt, "Better predicate testing",
	// AST 2011): any test that kills the kept mutants of the site also kills
	// this one when the predicate is evaluated once per test.
	PruneSubsumed = "ror-subsumed"
	// PruneDuplicate: an identical rewrite was already generated.
	PruneDuplicate = "duplicate"
)

// PruneRules lists the rules in the order they are applied.
var PruneRules = []string{PruneDeadCode, PruneIdentity, PruneDuplicate, PruneSubsumed}

// sufficientROR maps a comparison operator to the replacements kept for it.
// Ordered operands use the Kaminski et al. subset; for comparable but
// unordered operands (== and != only) the negation is subsumed by the two
// constants.
var sufficientROR = map[bool]map[string][]string{
	true: {
		"<":  {"<=", "!=", "false"},
		"<=": {"<", "==", "true"},
		">":  {">=", "!=", "false"},
		">=": {">", "==", "true"},
		"==": {"<=", ">=", "false"},
		"!=": {"<", ">", "true"},
	},
	false: {
		"==": {"true", "false"},
		"!=": {"true", "false"},
	},
}

// Prune marks redundant and equivalent mutants in place (Mutant.Pruned and
// StatusPruned) and returns how many each rule removed.
func Prune(ms []Mutant) map[string]int {
	counts := map[string]int{}
	seen := map[string]bool{}
	mark := func(m *Mutant, why string) {
		m.Pruned, m.Status = why, StatusPruned
		counts[why]++
	}
	for i := range ms {
		m := &ms[i]
		key := fmt.Sprintf("%s:%d:%d:%s", m.path, m.Offset, m.End, m.Replacement)
		switch {
		case m.dead:
			mark(m, PruneDeadCode)
		case m.identity:
			mark(m, PruneIdentity)
		case seen[key]:
			mark(m, PruneDuplicate)
		case m.Operator == Relational && !keepROR(m):
			mark(m, PruneSubsumed)
		}
		seen[key] = true
	}
	return counts
}

func keepROR(m *Mutant) bool {
	keep, ok := sufficientROR[m.ordered][m.siteOp]
	if !ok {
		return true
	}
	for _, k := range keep {
		if k == m.Replacement {
			return true
		}
	}
	return false
}
