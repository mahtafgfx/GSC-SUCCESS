import { useState } from 'react';
import { Globe, Plus, Trash2, Upload } from 'lucide-react';
import { FIXED_COLLEGE, getInstitutionsByCategory } from '../../data/catalogs';
import { parseInstitutionImport } from '../../lib/institutionImport';
import type { SiteSettings, StoryCategory } from '../../types';
import { GlassCard } from '../ui/Primitives';

interface AdminSettingsTabProps {
  settings: SiteSettings;
  mode?: 'all' | 'lists' | 'settings';
  onSave: (next: Omit<SiteSettings, 'updatedAt'>) => Promise<void>;
}

function ListEditor({
  title,
  items,
  placeholder,
  onChange,
}: {
  title: string;
  items: string[];
  placeholder: string;
  onChange: (next: string[]) => void;
}) {
  const [draft, setDraft] = useState('');

  const add = () => {
    const val = draft.trim();
    if (!val || items.includes(val)) return;
    onChange([...items, val]);
    setDraft('');
  };

  return (
    <GlassCard className="p-5 space-y-3">
      <h4 className="text-sm font-semibold text-[#F5F0FF]">{title}</h4>
      <div className="flex gap-2">
        <input
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              add();
            }
          }}
          placeholder={placeholder}
          className="cosmic-input min-h-[44px] py-2 text-base sm:text-sm flex-1"
        />
        <button
          type="button"
          onClick={add}
          className="inline-flex min-h-[44px] items-center gap-1 rounded-xl bg-[#B794F6] px-4 py-2 text-xs font-semibold text-[#14062B] hover:bg-[#D3BCFF] shrink-0"
        >
          <Plus className="h-3.5 w-3.5" />
          Add
        </button>
      </div>
      <div className="max-h-60 overflow-y-auto divide-y divide-[#B794F6]/10 pr-1">
        {items.map((item) => (
          <div
            key={item}
            className="flex min-h-[42px] items-center justify-between gap-2 py-2 text-xs text-[#E8DCFF]"
          >
            <span className="truncate">{item}</span>
            <button
              type="button"
              onClick={() => onChange(items.filter((x) => x !== item))}
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-[#9884BF] hover:bg-rose-500/10 hover:text-rose-300"
              aria-label={`Remove ${item}`}
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </div>
        ))}
      </div>
    </GlassCard>
  );
}

export function AdminSettingsTab({ settings, mode = 'all', onSave }: AdminSettingsTabProps) {
  const [featuredYear, setFeaturedYear] = useState(settings.featuredYear);
  const [limitPerGroup, setLimitPerGroup] = useState(settings.featuredLimitPerGroup);
  const [siteDomain, setSiteDomain] = useState(settings.siteDomain || '');
  const [institutions, setInstitutions] = useState(settings.institutions);
  const [institutionsByCategory, setInstitutionsByCategory] = useState(
    settings.institutionsByCategory ?? {}
  );
  const [importCategory, setImportCategory] = useState<StoryCategory>('Private University');
  const [institutionImportText, setInstitutionImportText] = useState('');
  const [importMessage, setImportMessage] = useState('');
  const [units, setUnits] = useState(settings.units);
  const [years, setYears] = useState<number[]>(settings.years);
  const [newYear, setNewYear] = useState('');
  const [saving, setSaving] = useState(false);

  const addYear = () => {
    const n = Number(newYear);
    if (!Number.isInteger(n) || n < 2000 || n > 2040 || years.includes(n)) return;
    setYears([...years, n].sort((a, b) => b - a));
    setNewYear('');
  };

  const importInstitutions = () => {
    const existing = institutionsByCategory[importCategory] ?? [];
    const candidates = parseInstitutionImport(institutionImportText);
    const existingNames = new Set(
      getInstitutionsByCategory(importCategory, institutionsByCategory).map((name) =>
        name.toLowerCase()
      )
    );
    const added = candidates.filter((name) => {
      const key = name.toLowerCase();
      if (existingNames.has(key)) return false;
      existingNames.add(key);
      return true;
    }).slice(0, Math.max(0, 300 - existing.length));

    if (added.length === 0) {
      setImportMessage(
        existing.length >= 300
          ? 'This category has reached the 300-institution limit.'
          : 'No valid new institution names found to import.'
      );
      return;
    }

    setInstitutionsByCategory({
      ...institutionsByCategory,
      [importCategory]: [...existing, ...added],
    });
    setInstitutionImportText('');
    setImportMessage(`Added ${added.length} institution name${added.length === 1 ? '' : 's'} to ${importCategory}.`);
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      await onSave({
        featuredYear,
        featuredLimitPerGroup: limitPerGroup,
        siteDomain: siteDomain.trim(),
        institutions,
        institutionsByCategory,
        units,
        colleges: [FIXED_COLLEGE],
        years,
      });
    } finally {
      setSaving(false);
    }
  };

  const showSettings = mode === 'all' || mode === 'settings';
  const showLists = mode === 'all' || mode === 'lists';
  const categoryInstitutionList = getInstitutionsByCategory(
    importCategory,
    institutionsByCategory
  );
  const customInstitutionNames = new Set(institutionsByCategory[importCategory] ?? []);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-[#F5F0FF]">
            {mode === 'lists' ? 'Manage Lists' : 'Site & Poster Settings'}
          </h2>
          <p className="text-xs text-[#9884BF]">
            {mode === 'lists'
              ? 'Update institution options, admission units, and active years.'
              : 'Configure your final website domain for posters and featured slider behavior.'}
          </p>
        </div>
        <button
          type="button"
          disabled={saving}
          onClick={handleSave}
          className="min-h-[44px] rounded-xl bg-[#B794F6] px-5 py-2.5 text-sm font-semibold text-[#14062B] hover:bg-[#D3BCFF] disabled:opacity-50"
        >
          {saving ? 'Saving...' : 'Save changes'}
        </button>
      </div>

      {showSettings && (
        <GlassCard className="p-5 sm:p-6 space-y-5">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <label className="block sm:col-span-2 lg:col-span-3">
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#C6B6E8]">
                <Globe className="h-3.5 w-3.5 text-[#B794F6]" />
                Final website domain (shown on posters)
              </span>
              <input
                type="text"
                value={siteDomain}
                onChange={(e) => setSiteDomain(e.target.value)}
                placeholder="e.g. gscsuccess.org"
                className="cosmic-input mt-1.5 min-h-[44px] text-base sm:text-sm"
              />
              <span className="mt-1 block text-[11px] text-[#9884BF]">
                Replaces long preview URLs in downloaded posters and individual cards.
              </span>
            </label>

            <label className="block">
              <span className="text-xs text-[#C6B6E8]">Featured year</span>
              <select
                value={featuredYear}
                onChange={(e) => setFeaturedYear(Number(e.target.value))}
                className="cosmic-input mt-1 min-h-[44px] py-2 text-base sm:text-sm"
              >
                {years.map((y) => (
                  <option key={y} value={y} className="bg-[#1A0B33]">
                    {y}
                  </option>
                ))}
              </select>
            </label>

            <label className="block">
              <span className="text-xs text-[#C6B6E8]">Students per group (1–50)</span>
              <input
                type="number"
                min={1}
                max={50}
                value={limitPerGroup}
                onChange={(e) =>
                  setLimitPerGroup(Math.max(1, Math.min(50, Number(e.target.value))))
                }
                className="cosmic-input mt-1 min-h-[44px] py-2 text-base sm:text-sm tabular-nums"
              />
            </label>

            <div>
              <span className="text-xs text-[#C6B6E8]">Manage years</span>
              <div className="mt-1 flex gap-2">
                <input
                  type="number"
                  placeholder="2027"
                  value={newYear}
                  onChange={(e) => setNewYear(e.target.value)}
                  className="cosmic-input min-h-[44px] py-2 text-base sm:text-sm tabular-nums flex-1"
                />
                <button
                  type="button"
                  onClick={addYear}
                  className="min-h-[44px] rounded-xl border border-[#B794F6]/30 px-4 text-xs font-medium text-[#D3BCFF] hover:bg-[#2A1450]"
                >
                  Add
                </button>
              </div>
              <div className="mt-2.5 flex flex-wrap gap-2 text-xs">
                {years.map((y) => (
                  <button
                    key={y}
                    type="button"
                    onClick={() => years.length > 1 && setYears(years.filter((v) => v !== y))}
                    className="rounded-lg border border-[#B794F6]/20 px-2 py-1 text-[#C6B6E8] hover:border-rose-400/40 hover:text-rose-300 tabular-nums"
                    title="Click to remove year"
                  >
                    {y} ×
                  </button>
                ))}
              </div>
            </div>
          </div>
        </GlassCard>
      )}

      {showLists && (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          <ListEditor
            title="Institutions"
            items={institutions}
            placeholder="Add institution name"
            onChange={setInstitutions}
          />
          <ListEditor
            title="Units"
            items={units}
            placeholder="Add unit name"
            onChange={setUnits}
          />
          <GlassCard className="p-5 space-y-3 lg:col-span-2">
            <h4 className="text-sm font-semibold text-[#F5F0FF]">Bulk import institutions</h4>
            <p className="text-xs text-[#9884BF]">
              Paste a table with SL, University, and Website columns, or one institution per line.
              Website columns and serial numbers are ignored; only university names are saved. Click
              Save changes after importing.
            </p>
            <label className="block">
              <span className="text-xs font-medium text-[#C6B6E8]">Category</span>
              <select
                value={importCategory}
                onChange={(e) => {
                  setImportCategory(e.target.value as StoryCategory);
                  setImportMessage('');
                }}
                className="cosmic-input mt-1 min-h-[44px] text-base sm:text-sm"
              >
                <option value="Medical">Medical</option>
                <option value="University">University</option>
                <option value="Abroad University">Abroad University</option>
                <option value="Private University">Private University</option>
                <option value="Engineering">Engineering</option>
                <option value="Other">Other</option>
              </select>
            </label>
            <textarea
              rows={5}
              value={institutionImportText}
              onChange={(e) => {
                setInstitutionImportText(e.target.value);
                setImportMessage('');
              }}
              placeholder={'North South University\twww.northsouth.edu\nNorth South University'}
              spellCheck={false}
              className="cosmic-input font-mono text-xs leading-relaxed"
            />
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p role="status" className="text-xs text-[#C6B6E8]">
                {importMessage ||
                  `${parseInstitutionImport(institutionImportText).length} name candidates · ${categoryInstitutionList.length} institutions in ${importCategory}.`}
              </p>
              <button
                type="button"
                onClick={importInstitutions}
                disabled={!institutionImportText.trim()}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-[#B794F6] px-4 py-2 text-xs font-semibold text-[#14062B] hover:bg-[#D3BCFF] disabled:opacity-50"
              >
                <Upload className="h-3.5 w-3.5" />
                Import names
              </button>
            </div>
            <div className="max-h-60 overflow-y-auto divide-y divide-[#B794F6]/10 rounded-xl border border-[#B794F6]/15 px-3">
              {categoryInstitutionList.length === 0 ? (
                <p className="py-3 text-xs text-[#9884BF]">
                  No institutions saved for {importCategory} yet.
                </p>
              ) : (
                categoryInstitutionList.map((name) => (
                  <div
                    key={name}
                    className="flex min-h-[42px] items-center justify-between gap-2 py-1 text-xs text-[#E8DCFF]"
                  >
                    <span>{name}</span>
                    {customInstitutionNames.has(name) && (
                      <button
                        type="button"
                        onClick={() =>
                          setInstitutionsByCategory({
                            ...institutionsByCategory,
                            [importCategory]: (institutionsByCategory[importCategory] ?? []).filter(
                              (item) => item !== name
                            ),
                          })
                        }
                        className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-[#9884BF] hover:bg-rose-500/10 hover:text-rose-300"
                        aria-label={`Remove ${name} from ${importCategory}`}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                ))
              )}
            </div>
          </GlassCard>
        </div>
      )}
    </div>
  );
}
