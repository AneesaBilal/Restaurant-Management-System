import React, { useState } from 'react';
import { Copy, Pencil, Plus, Star, Trash2 } from 'lucide-react';
import { useDB } from '../hooks/useDB';
import { Badge, Button, Confirm, Field, Input, Modal, PageHeader, SearchInput, Select, Textarea, Toggle } from '../components/ui';
import { DataTable, Column } from '../components/common/DataTable';
import { useToast } from '../components/common/Toast';
import { menuService } from '../services/menu.service';
import { cx, money, uid } from '../lib/utils';
import { Category, MenuItem, ModifierGroup, Recipe } from '../types';

export function MenuCategoriesPage() {
  const db = useDB();
  const toast = useToast();
  const [editing, setEditing] = useState<Category | null>(null);
  const [del, setDel] = useState<Category | null>(null);
  const save = () => {
    if (!editing) return;
    if (!editing.name.trim()) { toast.push('Category name is required.', 'error'); return; }
    menuService.saveCategory(editing);
    toast.push('Category "' + editing.name + '" saved.');
    setEditing(null);
  };
  const cols: Array<Column<Category>> = [
    { key: 'emoji', label: 'Icon', render: c => <span className="text-xl">{c.emoji}</span> },
    { key: 'name', label: 'Name', render: c => <span className="font-semibold">{c.name}</span>, sortValue: c => c.name },
    { key: 'items', label: 'Items', render: c => db.items.filter(i => i.categoryId === c.id).length + ' items' },
    { key: 'sortOrder', label: 'Order', sortValue: c => c.sortOrder },
    { key: 'active', label: 'Status', render: c => c.active ? <Badge tone="green">Active</Badge> : <Badge tone="gray">Inactive</Badge>, sortValue: c => c.active ? 1 : 0 },
    { key: 'act', label: 'Actions', render: c => (
      <div className="flex gap-1.5">
        <Button size="sm" variant="secondary" onClick={e => { e.stopPropagation(); setEditing(c); }}><Pencil className="h-3.5 w-3.5" /></Button>
        <Button size="sm" variant="ghost" onClick={e => { e.stopPropagation(); setDel(c); }}><Trash2 className="h-3.5 w-3.5 text-red-400" /></Button>
      </div>
    ) }
  ];
  return (
    <div>
      <PageHeader title="Menu Categories" subtitle="Organize how items appear on the POS and menus." actions={<Button onClick={() => setEditing({ id: uid(), name: '', emoji: '🍴', sortOrder: db.categories.length + 1, active: true })}><Plus className="h-4 w-4" /> Add Category</Button>} />
      <DataTable columns={cols} rows={db.categories} onRowClick={c => setEditing(c)} emptyTitle="No categories yet" />
      {editing && (
        <Modal open onClose={() => setEditing(null)} title={editing.name ? 'Edit Category' : 'New Category'} footer={<><Button variant="secondary" onClick={() => setEditing(null)}>Cancel</Button><Button onClick={save}>Save</Button></>}>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Name" required><Input value={editing.name} onChange={e => setEditing({ ...editing, name: e.target.value })} /></Field>
            <Field label="Emoji icon"><Input value={editing.emoji} onChange={e => setEditing({ ...editing, emoji: e.target.value })} /></Field>
            <Field label="Display order"><Input type="number" min={1} value={editing.sortOrder} onChange={e => setEditing({ ...editing, sortOrder: parseInt(e.target.value || '1', 10) })} /></Field>
            <div className="flex items-end gap-2 pb-1"><Toggle checked={editing.active} onChange={v => setEditing({ ...editing, active: v })} label="Active" /><span className="text-sm text-slate-500">Active</span></div>
          </div>
        </Modal>
      )}
      <Confirm open={!!del} onClose={() => setDel(null)} onConfirm={() => { if (del) { menuService.deleteCategory(del.id); toast.push('Category deleted.'); } }} title="Delete category?" message={'Items in "' + (del ? del.name : '') + '" will remain but lose their category.'} />
    </div>
  );
}

export function MenuItemsPage() {
  const db = useDB();
  const toast = useToast();
  const [q, setQ] = useState('');
  const [cat, setCat] = useState('all');
  const [editing, setEditing] = useState<MenuItem | null>(null);
  const [del, setDel] = useState<MenuItem | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const rows = db.items.filter(i => (cat === 'all' || i.categoryId === cat) && (!q.trim() || i.name.toLowerCase().indexOf(q.toLowerCase()) >= 0 || i.sku.toLowerCase().indexOf(q.toLowerCase()) >= 0));
  const blank = (): MenuItem => ({ id: uid(), name: '', sku: 'SKU-' + Math.floor(100 + Math.random() * 900), categoryId: db.categories[0]?.id || '', description: '', price: 0, cost: 0, emoji: '🍽️', color: 'bg-amber-100 dark:bg-amber-500/10', prepTime: 10, available: true, featured: false });
  const save = () => {
    if (!editing) return;
    const errs: Record<string, string> = {};
    if (!editing.name.trim()) errs.name = 'Item name is required.';
    if (editing.price <= 0) errs.price = 'Price must be greater than zero.';
    if (editing.cost < 0) errs.cost = 'Cost cannot be negative.';
    if (editing.prepTime < 0) errs.prepTime = 'Prep time cannot be negative.';
    setErrors(errs);
    if (Object.keys(errs).length) return;
    menuService.saveItem(editing);
    toast.push('Menu item "' + editing.name + '" saved.');
    setEditing(null);
  };
  const cols: Array<Column<MenuItem>> = [
    { key: 'name', label: 'Item', render: i => (
      <div className="flex items-center gap-2.5">
        <span className={cx('flex h-9 w-9 items-center justify-center rounded-lg text-lg', i.color)}>{i.emoji}</span>
        <div><p className="font-semibold">{i.name} {i.featured && <Star className="ml-0.5 inline h-3 w-3 fill-amber-400 text-amber-400" />}</p><p className="text-xs text-slate-400">{i.sku}</p></div>
      </div>
    ), sortValue: i => i.name },
    { key: 'category', label: 'Category', render: i => db.categories.find(c => c.id === i.categoryId)?.name || '-', sortValue: i => db.categories.find(c => c.id === i.categoryId)?.name || '' },
    { key: 'price', label: 'Price', render: i => <span className="font-semibold">{money(i.price, db.settings.currency)}</span>, sortValue: i => i.price },
    { key: 'cost', label: 'Cost', render: i => money(i.cost, db.settings.currency), sortValue: i => i.cost },
    { key: 'prepTime', label: 'Prep', render: i => i.prepTime + ' min', sortValue: i => i.prepTime },
    { key: 'available', label: 'Availability', render: i => (
      <button onClick={e => { e.stopPropagation(); menuService.toggleAvailability(i.id); toast.push(i.name + (i.available ? ' marked unavailable.' : ' is available again.')); }}>
        {i.available ? <Badge tone="green">Available</Badge> : <Badge tone="gray">Unavailable</Badge>}
      </button>
    ), sortValue: i => i.available ? 1 : 0 },
    { key: 'act', label: 'Actions', render: i => (
      <div className="flex gap-1.5">
        <Button size="sm" variant="secondary" onClick={e => { e.stopPropagation(); setErrors({}); setEditing(i); }}><Pencil className="h-3.5 w-3.5" /></Button>
        <Button size="sm" variant="ghost" onClick={e => { e.stopPropagation(); menuService.duplicateItem(i.id); toast.push('Duplicated "' + i.name + '".'); }}><Copy className="h-3.5 w-3.5" /></Button>
        <Button size="sm" variant="ghost" onClick={e => { e.stopPropagation(); setDel(i); }}><Trash2 className="h-3.5 w-3.5 text-red-400" /></Button>
      </div>
    ) }
  ];
  return (
    <div>
      <PageHeader title="Menu Items" subtitle="Add, price and manage availability for every dish." actions={<Button onClick={() => { setErrors({}); setEditing(blank()); }}><Plus className="h-4 w-4" /> Add Item</Button>} />
      <div className="mb-4 flex flex-wrap gap-2">
        <div className="w-full sm:w-72"><SearchInput value={q} onChange={setQ} placeholder="Search items or SKU..." /></div>
        <Select value={cat} onChange={e => setCat(e.target.value)} className="w-auto" aria-label="Category filter">
          <option value="all">All categories</option>
          {db.categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
        </Select>
      </div>
      <DataTable columns={cols} rows={rows} onRowClick={i => { setErrors({}); setEditing(i); }} emptyTitle="No menu items found" />
      {editing && (
        <Modal open onClose={() => setEditing(null)} title={editing.name ? 'Edit Item' : 'New Menu Item'} wide footer={<><Button variant="secondary" onClick={() => setEditing(null)}>Cancel</Button><Button onClick={save}>Save item</Button></>}>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Item name" required error={errors.name}><Input value={editing.name} onChange={e => setEditing({ ...editing, name: e.target.value })} /></Field>
            <Field label="Category" required><Select value={editing.categoryId} onChange={e => setEditing({ ...editing, categoryId: e.target.value })}>{db.categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</Select></Field>
            <Field label={'Price (' + db.settings.currency + ')'} required error={errors.price}><Input type="number" min="0" step="0.01" value={editing.price} onChange={e => setEditing({ ...editing, price: parseFloat(e.target.value || '0') })} /></Field>
            <Field label={'Cost price (' + db.settings.currency + ')'} error={errors.cost}><Input type="number" min="0" step="0.01" value={editing.cost} onChange={e => setEditing({ ...editing, cost: parseFloat(e.target.value || '0') })} /></Field>
            <Field label="Emoji image"><Input value={editing.emoji} onChange={e => setEditing({ ...editing, emoji: e.target.value })} /></Field>
            <Field label="Preparation time (min)" error={errors.prepTime}><Input type="number" min="0" value={editing.prepTime} onChange={e => setEditing({ ...editing, prepTime: parseInt(e.target.value || '0', 10) })} /></Field>
            <div className="flex items-center gap-5 sm:col-span-2">
              <div className="flex items-center gap-2"><Toggle checked={editing.available} onChange={v => setEditing({ ...editing, available: v })} label="Available" /><span className="text-sm text-slate-500">Available</span></div>
              <div className="flex items-center gap-2"><Toggle checked={editing.featured} onChange={v => setEditing({ ...editing, featured: v })} label="Featured" /><span className="text-sm text-slate-500">Featured</span></div>
            </div>
            <div className="sm:col-span-2"><Field label="Description"><Textarea value={editing.description} onChange={e => setEditing({ ...editing, description: e.target.value })} /></Field></div>
          </div>
        </Modal>
      )}
      <Confirm open={!!del} onClose={() => setDel(null)} onConfirm={() => { if (del) { menuService.deleteItem(del.id); toast.push('Menu item deleted.'); } }} title="Delete menu item?" message={'"' + (del ? del.name : '') + '" and its recipe will be permanently removed.'} />
    </div>
  );
}

export function MenuModifiersPage() {
  const db = useDB();
  const toast = useToast();
  const [editing, setEditing] = useState<ModifierGroup | null>(null);
  const [del, setDel] = useState<ModifierGroup | null>(null);
  const save = () => {
    if (!editing) return;
    if (!editing.name.trim()) { toast.push('Modifier group name is required.', 'error'); return; }
    if (editing.options.some(o => !o.name.trim())) { toast.push('Every option needs a name.', 'error'); return; }
    if (editing.options.some(o => o.price < 0)) { toast.push('Option prices cannot be negative.', 'error'); return; }
    menuService.saveModifierGroup(editing);
    toast.push('Modifier group "' + editing.name + '" saved.');
    setEditing(null);
  };
  return (
    <div>
      <PageHeader title="Menu Modifiers" subtitle="Sizes, extras and choices customers can add to items." actions={<Button onClick={() => setEditing({ id: uid(), name: '', categoryIds: [], required: false, maxSelect: 3, options: [] })}><Plus className="h-4 w-4" /> Add Modifier Group</Button>} />
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {db.modifiers.map(g => (
          <div key={g.id} className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <div className="mb-2 flex items-start justify-between">
              <div>
                <p className="font-semibold text-slate-800 dark:text-slate-100">{g.name}</p>
                <p className="text-xs text-slate-400">Applies to: {g.categoryIds.map(c => db.categories.find(x => x.id === c)?.name).filter(Boolean).join(', ') || 'None'}</p>
              </div>
              <div className="flex gap-1">
                <button onClick={() => setEditing(g)} aria-label="Edit" className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"><Pencil className="h-4 w-4" /></button>
                <button onClick={() => setDel(g)} aria-label="Delete" className="rounded-lg p-1.5 text-red-400 hover:bg-red-50 dark:hover:bg-red-500/10"><Trash2 className="h-4 w-4" /></button>
              </div>
            </div>
            <div className="mb-2 flex gap-1.5">
              {g.required ? <Badge tone="amber">Required</Badge> : <Badge tone="gray">Optional</Badge>}
              <Badge tone="blue">Max {g.maxSelect}</Badge>
            </div>
            <ul className="space-y-1 text-sm">
              {g.options.map(o => (
                <li key={o.id} className="flex justify-between rounded-lg bg-stone-50 px-2.5 py-1.5 dark:bg-slate-950/50">
                  <span className="text-slate-600 dark:text-slate-300">{o.name}</span>
                  <span className="font-medium text-slate-500">{o.price > 0 ? '+' + money(o.price, db.settings.currency) : 'Free'}</span>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      {editing && (
        <Modal open onClose={() => setEditing(null)} title={editing.name ? 'Edit Modifiers' : 'New Modifier Group'} wide footer={<><Button variant="secondary" onClick={() => setEditing(null)}>Cancel</Button><Button onClick={save}>Save group</Button></>}>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Group name" required><Input value={editing.name} onChange={e => setEditing({ ...editing, name: e.target.value })} placeholder="e.g. Burger Options" /></Field>
            <Field label="Max selections"><Input type="number" min={1} value={editing.maxSelect} onChange={e => setEditing({ ...editing, maxSelect: Math.max(1, parseInt(e.target.value || '1', 10)) })} /></Field>
            <div className="sm:col-span-2">
              <p className="mb-1.5 text-sm font-medium text-slate-600 dark:text-slate-300">Applies to categories</p>
              <div className="flex flex-wrap gap-2">
                {db.categories.map(c => {
                  const on = editing.categoryIds.indexOf(c.id) >= 0;
                  return <button key={c.id} onClick={() => setEditing({ ...editing, categoryIds: on ? editing.categoryIds.filter(x => x !== c.id) : [...editing.categoryIds, c.id] })}
                    className={'rounded-full border px-3 py-1 text-xs font-medium ' + (on ? 'border-amber-600 bg-amber-600 text-white' : 'border-slate-300 text-slate-500 dark:border-slate-700 dark:text-slate-400')}>{c.emoji} {c.name}</button>;
                })}
              </div>
            </div>
            <div className="flex items-center gap-2 sm:col-span-2"><Toggle checked={editing.required} onChange={v => setEditing({ ...editing, required: v })} label="Required" /><span className="text-sm text-slate-500">Customers must choose from this group</span></div>
            <div className="sm:col-span-2">
              <div className="mb-1.5 flex items-center justify-between">
                <p className="text-sm font-medium text-slate-600 dark:text-slate-300">Options</p>
                <Button size="sm" variant="secondary" onClick={() => setEditing({ ...editing, options: [...editing.options, { id: uid(), name: '', price: 0 }] })}><Plus className="h-3.5 w-3.5" /> Add option</Button>
              </div>
              <div className="space-y-2">
                {editing.options.map((o, idx) => (
                  <div key={o.id} className="flex items-center gap-2">
                    <Input value={o.name} onChange={e => setEditing({ ...editing, options: editing.options.map((x, i) => i === idx ? { ...x, name: e.target.value } : x) })} placeholder="Option name" />
                    <Input type="number" step="0.01" min="0" className="w-28" value={o.price} onChange={e => setEditing({ ...editing, options: editing.options.map((x, i) => i === idx ? { ...x, price: parseFloat(e.target.value || '0') } : x) })} aria-label="Price adjustment" />
                    <button onClick={() => setEditing({ ...editing, options: editing.options.filter((_, i) => i !== idx) })} aria-label="Remove option" className="rounded-lg p-2 text-red-400 hover:bg-red-50 dark:hover:bg-red-500/10"><Trash2 className="h-4 w-4" /></button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </Modal>
      )}
      <Confirm open={!!del} onClose={() => setDel(null)} onConfirm={() => { if (del) { menuService.deleteModifierGroup(del.id); toast.push('Modifier group deleted.'); } }} title="Delete modifier group?" message={'"' + (del ? del.name : '') + '" will no longer appear in the POS.'} />
    </div>
  );
}

export function MenuRecipesPage() {
  const db = useDB();
  const toast = useToast();
  const [itemId, setItemId] = useState(db.items[0]?.id || '');
  const recipe = db.recipes.find(r => r.menuItemId === itemId);
  const [lines, setLines] = useState(recipe ? recipe.lines : []);
  const selectItem = (id: string) => {
    setItemId(id);
    const r = db.recipes.find(x => x.menuItemId === id);
    setLines(r ? r.lines.map(l => ({ ...l })) : []);
  };
  const save = () => {
    if (!itemId) return;
    if (lines.some(l => !l.ingredientId || l.qty <= 0)) { toast.push('Every recipe line needs an ingredient and a positive quantity.', 'error'); return; }
    menuService.saveRecipe({ menuItemId: itemId, lines });
    toast.push('Recipe saved. Inventory will deduct automatically when this item sells.');
  };
  const item = db.items.find(i => i.id === itemId);
  return (
    <div>
      <PageHeader title="Recipes" subtitle="Link ingredients to menu items for automatic inventory deduction." />
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[320px_1fr]">
        <div className="max-h-[70vh] overflow-y-auto rounded-xl border border-slate-200 bg-white p-2 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          {db.items.map(i => (
            <button key={i.id} onClick={() => selectItem(i.id)} className={'mb-0.5 flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm ' + (itemId === i.id ? 'bg-amber-600 text-white' : 'text-slate-600 hover:bg-stone-100 dark:text-slate-300 dark:hover:bg-slate-800')}>
              <span>{i.emoji}</span> <span className="truncate">{i.name}</span>
            </button>
          ))}
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          {item ? (
            <>
              <div className="mb-4 flex items-center gap-3">
                <span className={cx('flex h-12 w-12 items-center justify-center rounded-xl text-2xl', item.color)}>{item.emoji}</span>
                <div><h2 className="font-bold text-slate-800 dark:text-slate-100">{item.name}</h2><p className="text-xs text-slate-400">{item.sku} - sold for {money(item.price, db.settings.currency)}</p></div>
              </div>
              <div className="space-y-2">
                {lines.map((l, idx) => (
                  <div key={idx} className="flex items-center gap-2">
                    <Select value={l.ingredientId} onChange={e => setLines(lines.map((x, i) => i === idx ? { ...x, ingredientId: e.target.value } : x))} aria-label="Ingredient">
                      <option value="">Select ingredient...</option>
                      {db.ingredients.map(ing => <option key={ing.id} value={ing.id}>{ing.name} ({ing.unit})</option>)}
                    </Select>
                    <Input type="number" step="0.001" min="0" className="w-28" value={l.qty} onChange={e => setLines(lines.map((x, i) => i === idx ? { ...x, qty: parseFloat(e.target.value || '0') } : x))} aria-label="Quantity" />
                    <span className="w-10 text-xs text-slate-400">{db.ingredients.find(ing => ing.id === l.ingredientId)?.unit || ''}</span>
                    <button onClick={() => setLines(lines.filter((_, i) => i !== idx))} aria-label="Remove line" className="rounded-lg p-2 text-red-400 hover:bg-red-50 dark:hover:bg-red-500/10"><Trash2 className="h-4 w-4" /></button>
                  </div>
                ))}
              </div>
              <div className="mt-4 flex gap-2">
                <Button variant="secondary" onClick={() => setLines([...lines, { ingredientId: '', qty: 1 }])}><Plus className="h-4 w-4" /> Add ingredient</Button>
                <Button onClick={save}>Save recipe</Button>
              </div>
            </>
          ) : <p className="text-sm text-slate-400">Select a menu item to edit its recipe.</p>}
        </div>
      </div>
    </div>
  );
}
