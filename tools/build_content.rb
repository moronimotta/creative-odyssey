#!/usr/bin/env ruby
# frozen_string_literal: true
#
# Turns content/greek-module-1-spec.md into JSON the site can load:
#   backend/content/module-1/module.json    module meta, lesson summaries, all paradigms
#   backend/content/module-1/lesson-N.json  one file per lesson
#   backend/content/module-1/test.json      module test
#
# The spec stays the single source of truth: edit the Markdown, re-run this script.
#   ruby tools/build_content.rb
#
# Uses only the Ruby standard library (YAML + JSON), so it runs on stock macOS Ruby.

require "yaml"
require "json"
require "cgi"
require "fileutils"

ROOT = File.expand_path("..", __dir__)
SRC  = File.join(ROOT, "content", "greek-module-1-spec.md")
OUT  = File.join(ROOT, "backend", "content", "module-1")  # embedded in the Go server; served only via the API, behind login

# ---------- tiny Markdown → HTML (only what the spec uses) ----------

GREEK_CH = "[\\p{Greek}\\p{Mn}᾽’]"
GREEK_RUN = /#{GREEK_CH}+(?:[ ,.·;\-]+#{GREEK_CH}+|\(#{GREEK_CH}+\))*/

def inline(text)
  html = CGI.escapeHTML(text)
  html = html.gsub(GREEK_RUN) { |m| %(<span lang="grc" class="greek">#{m}</span>) }
  html = html.gsub(/\*\*(.+?)\*\*/, '<strong>\1</strong>')
  html = html.gsub(/(?<![*\w])\*(?!\s)(.+?)(?<!\s)\*(?![*\w])/, '<em>\1</em>')
  html.gsub(/`([^`]+)`/, '<code>\1</code>')
end

def table_html(rows)
  cells = rows.map { |r| r.strip.sub(/\A\|/, "").sub(/\|\z/, "").split("|").map(&:strip) }
  head, body = cells[0], cells[2..] || []
  out = +%(<div class="table-wrap"><table class="md-table"><thead><tr>)
  head.each { |c| out << "<th>#{inline(c)}</th>" }
  out << "</tr></thead><tbody>"
  body.each do |r|
    out << "<tr>"
    r.each_with_index { |c, i| out << (i.zero? ? "<th scope=\"row\">#{inline(c)}</th>" : "<td>#{inline(c)}</td>") }
    out << "</tr>"
  end
  out << "</tbody></table></div>"
end

def md_to_html(md)
  blocks = []
  lines = md.lines.map(&:rstrip)
  i = 0
  while i < lines.length
    line = lines[i]
    if line.strip.empty? || line.strip == "---"
      i += 1
    elsif line.start_with?("|")
      rows = []
      rows << lines[i] && i += 1 while i < lines.length && lines[i].start_with?("|")
      blocks << table_html(rows)
    elsif line =~ /\A[*-] /
      items = []
      while i < lines.length && lines[i] =~ /\A[*-] /
        items << lines[i].sub(/\A[*-] /, "")
        i += 1
        items[-1] += " " + lines[i].strip and i += 1 while i < lines.length && lines[i] =~ /\A\s+\S/
      end
      blocks << "<ul>" + items.map { |t| "<li>#{inline(t)}</li>" }.join + "</ul>"
    elsif line =~ /\A\d+\. /
      items = []
      while i < lines.length && lines[i] =~ /\A\d+\. /
        items << lines[i].sub(/\A\d+\. /, "")
        i += 1
      end
      blocks << "<ol>" + items.map { |t| "<li>#{inline(t)}</li>" }.join + "</ol>"
    else
      para = []
      while i < lines.length && !lines[i].strip.empty? && !lines[i].start_with?("|") && lines[i] !~ /\A([*-]|\d+\.) /
        para << lines[i].strip
        i += 1
      end
      blocks << "<p>#{inline(para.join(' '))}</p>"
    end
  end
  blocks.join("\n")
end

# ---------- spec parsing ----------

FENCE = /```yaml\n# block: ([\w-]+)\n(.*?)```/m

def yaml_blocks(text)
  text.scan(FENCE).map { |name, body| [name, YAML.safe_load(body)] }
end

def strip_fences(text)
  text.gsub(/```.*?```/m, "")
end

def parse_table(md)
  rows = md.lines.select { |l| l.start_with?("|") }
  rows[2..].map { |r| r.strip.sub(/\A\|/, "").sub(/\|\z/, "").split("|").map(&:strip) }
end

def parse_lesson(num, heading, body)
  lesson = { "n" => num, "heading" => heading }
  pre, *subs = body.split(/^### /)
  yaml_blocks(pre).each { |name, data| lesson[name] = data }

  subs.each do |sub|
    title, rest = sub.split("\n", 2)
    rest ||= ""
    yaml_blocks(rest).each do |name, data|
      if name == "reading"
        lesson["reading"] = data
      else
        lesson[name] = data
      end
    end
    prose = strip_fences(rest).strip
    case title
    when /\AGrammar/
      lesson["grammar_html"] = md_to_html(prose)
    when /\AAlphabet/
      lesson["alphabet"] = parse_table(prose).map do |u, l, name, sound, ipa|
        { "upper" => u, "lower" => l, "name" => name, "sound" => sound, "ipa" => ipa }
      end
      notes = prose.lines.reject { |l| l.start_with?("|") }.join
      lesson["alphabet_html"] = md_to_html(notes)
    when /\AMastery/
      lesson["mastery_html"] = md_to_html(prose)
    end
  end

  meta = lesson.delete("meta") || {}
  lesson.merge!(meta)
  (lesson["vocab"] || []).each_with_index do |v, idx|
    v["id"] = "#{lesson['id']}-v#{idx}"
    v["freq_tier"] ||= "core"
  end
  lesson
end

src = File.read(SRC, encoding: "UTF-8")
content = src[/^## 8\. Module 1 content\n(.*?)^## 9\./m, 1] or abort "Section 8 not found"

module_meta = yaml_blocks(content.split(/^## Lesson /).first).to_h["module"]
lesson_chunks = content.scan(/^## Lesson (\d+) — (.+?)\n(.*?)(?=^## )/m)
test_chunk = content[/^## Module 1 test\n(.*)\z/m, 1]

lessons = lesson_chunks.map { |n, heading, body| parse_lesson(n.to_i, heading, body) }
test = yaml_blocks(test_chunk).to_h["test"]

paradigms = {}
lessons.each { |l| (l["paradigms"] || []).each { |p| paradigms[p["id"]] = p.merge("lesson" => l["id"]) } }

FileUtils.mkdir_p(OUT)
lessons.each do |l|
  File.write(File.join(OUT, "lesson-#{l['n']}.json"), JSON.pretty_generate(l))
end
File.write(File.join(OUT, "test.json"), JSON.pretty_generate(test))

summary_keys = %w[id n title greek_title est_minutes odyssey_ref story_context grammar_focus]
File.write(File.join(OUT, "module.json"), JSON.pretty_generate(
  module_meta.merge(
    "lesson_summaries" => lessons.map { |l| l.slice(*summary_keys) },
    "paradigms" => paradigms
  )
))

puts "Built #{lessons.size} lessons, #{paradigms.size} paradigms, test with #{test['items'].size} items → #{OUT}"
lessons.each do |l|
  ex = (l["exercises"] || []).size
  puts "  lesson #{l['n']}: #{l['title']} — vocab #{(l['vocab'] || []).size}, reading #{(l.dig('reading', 'lines') || []).size} lines, exercises #{ex}"
end

# ---------- dictionary (public): every vocab word, merged across lessons, with its origin ----------

ORIGINS = YAML.safe_load(File.read(File.join(ROOT, "content", "dictionary-origins.yaml"), encoding: "UTF-8")) || {}

# "ὁ ἑταῖρος, -ου" → "ἑταῖρος";  "ἔξω (+ gen.)" → "ἔξω";  "τίς; τί;" → "τίς"
def headword(v)
  s = (v["lemma"] || v["gr"]).sub(/\A(?:ὁ \/ ἡ|ὁ|ἡ|τὸ|οἱ)\s+/, "")
  s.split(/[,;\/(]| \+/).first.strip
end

entries = {}
lessons.each do |l|
  (l["vocab"] || []).each do |v|
    hw = headword(v)
    e = entries[hw] ||= { "id" => hw, "headword" => hw, "lessons" => [] }
    e["lessons"] |= [l["n"]]
    # Keep the fullest dictionary form and gloss (later lessons add the genitive etc.).
    e["forms"] = v["gr"] if e["forms"].nil? || v["gr"].length > e["forms"].length
    e["en"] = v["en"] if e["en"].nil? || v["en"].length > e["en"].length
    %w[pos gender note].each { |k| e[k] ||= v[k] if v[k] }
    e["pos"] = v["pos"] if e["pos"] == "name" && v["pos"] == "n"
  end
end

missing = entries.keys - ORIGINS.keys
warn "Dictionary: no origin written for #{missing.join(', ')}" unless missing.empty?
entries.each_value do |e|
  o = ORIGINS[e["headword"]] or next
  e["origin"] = o["origin"]
  e["english"] = o["english"] || []
end

DICT = File.join(ROOT, "backend", "content", "dictionary.json")
File.write(DICT, JSON.pretty_generate(entries.values))
puts "Dictionary: #{entries.size} headwords → #{DICT}"
