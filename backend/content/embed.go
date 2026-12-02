// Package content holds the generated lesson data (tools/build_content.rb writes it here),
// embedded in the server binary so it deploys anywhere with no extra files.
package content

import "embed"

//go:embed dictionary.json module-1/*.json
var FS embed.FS
