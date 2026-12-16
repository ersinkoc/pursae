package webbuilder

import (
	"encoding/json"
	"fmt"
	"regexp"
	"sort"
	"strings"
)

// Global classes (contract §8.1, "Global classes"): named style sets of the site, kept in one
// option and applied to builder-section elements by id. They have the shape of local styles
// (LocalStyles: id → {label, v: device × state × declarations}); the label is the class's name.
//
// A section names the classes of its elements in `cls` (element key → class ids, the keys of
// `els` and `local`). renderStatic prints them as data-wb-cls="<id> <id>" and the server prints
// one stylesheet of every class (ClassesCSS) on a page whose markup uses one, so a class edit
// shows on every page at once, without publishing them again.

// ClassIDRE is a class id ("c_" and 4…24 lower-case letters and digits).
var ClassIDRE = regexp.MustCompile(`^c_[a-z0-9]{4,24}$`)

// Limits of the classes.
const (
	MaxClasses           = 500 // classes of a site
	MaxClassLabel        = 80  // bytes of a class name
	MaxClassesPerElement = 8
	MaxClassesBytes      = 512 << 10
)

// ClassesAttr is the attribute renderStatic prints on an element with classes.
const ClassesAttr = "data-wb-cls"

// ClassSelector is a class's published selector.
func ClassSelector(id string) string { return `[` + ClassesAttr + `~="` + id + `"]` }

// ParseClasses reads the stored classes (the option's JSON); nil when empty or unreadable.
func ParseClasses(raw string) LocalStyles {
	var l LocalStyles
	if strings.TrimSpace(raw) == "" || json.Unmarshal([]byte(raw), &l) != nil {
		return nil
	}
	return l
}

// CheckClasses validates the classes a site stores: ids, names (required), and every variant by
// the rules of local styles. The messages are "<id>: <problem>".
func CheckClasses(l LocalStyles) []string {
	raw, _ := json.Marshal(l)
	if len(raw) > MaxClassesBytes {
		return []string{fmt.Sprintf("classes are larger than %d bytes", MaxClassesBytes)}
	}
	if len(l) > MaxClasses {
		return []string{fmt.Sprintf("more than %d classes", MaxClasses)}
	}
	var out []string
	for id, e := range l {
		if !ClassIDRE.MatchString(id) {
			continue // reported below
		}
		if n := strings.TrimSpace(e.Label); n == "" || len(n) > MaxClassLabel || strings.ContainsAny(n, "<>\"") {
			out = append(out, id+": a class needs a name of 1 to 80 characters, without < > \"")
		}
	}
	for _, p := range checkLocalIDs(l, len(raw), ClassIDRE) {
		out = append(out, strings.Trim(fmt.Sprint(p.path...), "[]")+": "+p.msg)
	}
	sort.Strings(out)
	return out
}

// ClassesCSS is the stylesheet of the classes: like a builder section's local styles (@container
// devices, every declaration !important) against [data-wb-cls~="<id>"]. The rules have the same
// specificity as an element's own local styles and come before them, so an element's own value
// wins over its class's. Mirrored by upstream localStyles.ts classesCSS.
func ClassesCSS(l LocalStyles) string {
	return localCSS(l, DefaultBreakpoints, ClassSelector, ClassIDRE, "@container", true)
}

// checkCls validates a section's `cls` (element key → class ids).
func checkCls(cls map[string][]string) []localProblem {
	var out []localProblem
	if len(cls) > MaxLocalElements {
		return append(out, localProblem{nil, fmt.Sprintf("more than %d elements", MaxLocalElements)})
	}
	for k, ids := range cls {
		if !NativeLocalKeyRE.MatchString(k) {
			out = append(out, localProblem{[]any{k}, "bad element key"})
			continue
		}
		if len(ids) > MaxClassesPerElement {
			out = append(out, localProblem{[]any{k}, fmt.Sprintf("more than %d classes", MaxClassesPerElement)})
			continue
		}
		for i, id := range ids {
			if !ClassIDRE.MatchString(id) {
				out = append(out, localProblem{[]any{k, i}, "bad class id"})
			}
		}
	}
	sort.Slice(out, func(i, j int) bool { return fmt.Sprint(out[i].path...) < fmt.Sprint(out[j].path...) })
	return out
}
