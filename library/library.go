// Package library embeds the themes of the theme library that carry Pursae Web Builder parts
// (theme.json "web_builder"). The library itself comes from Pursae Manager; these copies keep the
// Web Builder's first-run choice and its Theme Library from being empty on a site whose Manager
// does not list them (yet), is unreachable or is switched off (internal/server/theme_library.go,
// builtinWBThemes).
//
// The classic themes carry no builder parts and are not embedded (embed.go).
package library

import "io/fs"

// BuilderThemes is one theme package directory per slug (fernwood/theme.json, …).
func BuilderThemes() fs.FS {
	sub, err := fs.Sub(builderThemes, "themes")
	if err != nil {
		panic(err)
	}
	return sub
}
