// Used by the release workflow to process the changelog
// and remove unwanted lines before including it in the release notes.
import fs from 'node:fs';

// Read the CHANGELOG.md file
const changelog = fs.readFileSync('CHANGELOG.md', 'utf8');

// Remove unwanted lines
const filteredChangelog = changelog.trim()
	.split('\n')
	.filter((line) => { return !line.startsWith('# Changelog') && !line.startsWith('## ...release'); })
	.join('\n');

// Output the filtered content
console.log(filteredChangelog);