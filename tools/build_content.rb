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
require "set"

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

# ---------- Portuguese (and any other language): the same lessons with the English text swapped ----------
#
# content/i18n/pt.json maps English → Portuguese, keyed by the exact English string (long HTML
# sections are split into blocks, one per paragraph, list or table). Only text fields are touched,
# never ids, codes or Greek, and every translation must keep the Greek of its English source exactly
# (same Greek words, same order); otherwise the English is kept and the build warns. Anything not
# translated yet stays English. content/i18n/pt-todo.json lists what's left.

NOT_TEXT = %w[id type kind mode grading order freq_tier pos gender generate_from items_from paradigm lemma gr
              translit ipa upper lower answer tags accents_default voice case number person tense mood
              stem ending form cells n est_minutes pass_mark accept_alt strict_nu greek_title].to_set
HTML_FIELDS = %w[grammar_html alphabet_html mastery_html].to_set
GREEK_ONLY = /\A[\p{Greek}\p{Mn}\s\p{P}\d᾽’]*\z/

def greek_runs(s)
  s.scan(GREEK_RUN)
end

def textual?(s)
  s.is_a?(String) && s =~ /\p{Latin}{2}/ && s !~ GREEK_ONLY
end

def html_blocks(html)
  html.split(%r{(?<=</p>|</ul>|</ol>|</h3>|</h4>|</div>|</table>|</blockquote>)}).map(&:strip).reject(&:empty?)
end

# Calls blk with every translatable English string in obj (key = the field it sits in).
def each_text(obj, key = nil, &blk)
  case obj
  when Hash then obj.each { |k, v| each_text(v, k, &blk) unless NOT_TEXT.include?(k) }
  when Array then obj.each { |v| each_text(v, key, &blk) }
  when String
    if HTML_FIELDS.include?(key) then html_blocks(obj).each { |b| blk.call(b) if textual?(b) }
    elsif textual?(obj) then blk.call(obj)
    end
  end
end

def translate_obj(obj, dict, used, key = nil)
  case obj
  when Hash then obj.to_h { |k, v| [k, NOT_TEXT.include?(k) ? v : translate_obj(v, dict, used, k)] }
  when Array
    out = obj.map { |v| translate_obj(v, dict, used, key) }
    # Accepted answers: the translated spelling and the original both count ("Odisseu" or "Odysseus").
    key == "accepted" ? (out + obj).uniq : out
  when String
    tr = ->(s) { (t = dict[s]) && !t.strip.empty? ? (used << s; t) : s }
    HTML_FIELDS.include?(key) ? html_blocks(obj).map(&tr).join("\n") : (textual?(obj) ? tr.(obj) : obj)
  else obj
  end
end

LANGS = { "pt" => "Portuguese" }
LANGS.each do |lang, name|
  dir = File.join(ROOT, "content", "i18n")
  path = File.join(dir, "#{lang}.json")
  dict = File.exist?(path) ? JSON.parse(File.read(path, encoding: "UTF-8")) : {}

  # Safety: a translation that changes the Greek is ignored.
  dict.reject! do |en, tr|
    bad = !tr.to_s.strip.empty? && greek_runs(en) != greek_runs(tr.to_s)
    warn "#{name}: Greek differs, keeping English for: #{en[0, 70]}…" if bad
    bad
  end

  out = File.join(ROOT, "backend", "content", lang, "module-1")
  FileUtils.mkdir_p(out)
  used = Set.new
  needed = []
  lessons.each do |l|
    each_text(l) { |s| needed << s }
    File.write(File.join(out, "lesson-#{l['n']}.json"), JSON.pretty_generate(translate_obj(l, dict, used)))
  end
  each_text(test) { |s| needed << s }
  File.write(File.join(out, "test.json"), JSON.pretty_generate(translate_obj(test, dict, used)))
  mod = module_meta.merge("lesson_summaries" => lessons.map { |l| l.slice(*summary_keys) }, "paradigms" => paradigms)
  each_text(mod) { |s| needed << s }
  File.write(File.join(out, "module.json"), JSON.pretty_generate(translate_obj(mod, dict, used)))

  # Dictionary: meanings from the same file; origins and modern derivatives from dictionary-origins.<lang>.yaml.
  origins_path = File.join(ROOT, "content", "dictionary-origins.#{lang}.yaml")
  origins = File.exist?(origins_path) ? (YAML.safe_load(File.read(origins_path, encoding: "UTF-8")) || {}) : {}
  dict_entries = entries.values.map do |e|
    t = e.merge("en" => translate_obj(e["en"], dict, used), "note" => e["note"] && translate_obj(e["note"], dict, used))
    if (o = origins[e["headword"]])
      t["origin"] = o["origin"]
      t["english"] = o["derived"] || []
    end
    t.compact
  end
  entries.each_value { |e| needed << e["en"] if textual?(e["en"]) }
  File.write(File.join(ROOT, "backend", "content", lang, "dictionary.json"), JSON.pretty_generate(dict_entries))

  needed.uniq!
  todo = needed.reject { |s| dict.key?(s) && !dict[s].strip.empty? }
  File.write(File.join(dir, "#{lang}-todo.json"), JSON.pretty_generate(todo.to_h { |s| [s, ""] })) if Dir.exist?(dir)
  no_origin = entries.keys - origins.keys
  puts "#{name}: #{needed.size - todo.size}/#{needed.size} course strings translated, " \
       "#{entries.size - no_origin.size}/#{entries.size} word origins → backend/content/#{lang}"
end
