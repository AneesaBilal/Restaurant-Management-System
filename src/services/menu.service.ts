import { mutate } from '../lib/db';
import { uid } from '../lib/utils';
import { Category, MenuItem, ModifierGroup, Recipe } from '../types';

export const menuService = {
  saveCategory(cat: Category): void {
    mutate(db => {
      const i = db.categories.findIndex(c => c.id === cat.id);
      if (i >= 0) db.categories[i] = cat; else db.categories.push(cat);
      db.categories.sort((a, b) => a.sortOrder - b.sortOrder);
    });
  },
  deleteCategory(id: string): void { mutate(db => { db.categories = db.categories.filter(c => c.id !== id); }); },
  saveItem(item: MenuItem): void {
    mutate(db => { const i = db.items.findIndex(x => x.id === item.id); if (i >= 0) db.items[i] = item; else db.items.push(item); });
  },
  deleteItem(id: string): void { mutate(db => { db.items = db.items.filter(x => x.id !== id); db.recipes = db.recipes.filter(r => r.menuItemId !== id); }); },
  duplicateItem(id: string): void {
    mutate(db => {
      const src = db.items.find(x => x.id === id);
      if (!src) return;
      const copy: MenuItem = { ...src, id: uid(), name: src.name + ' (Copy)', sku: src.sku + '-C', featured: false };
      db.items.push(copy);
    });
  },
  toggleAvailability(id: string): void { mutate(db => { const it = db.items.find(x => x.id === id); if (it) it.available = !it.available; }); },
  saveModifierGroup(g: ModifierGroup): void {
    mutate(db => { const i = db.modifiers.findIndex(x => x.id === g.id); if (i >= 0) db.modifiers[i] = g; else db.modifiers.push(g); });
  },
  deleteModifierGroup(id: string): void { mutate(db => { db.modifiers = db.modifiers.filter(g => g.id !== id); }); },
  saveRecipe(recipe: Recipe): void {
    mutate(db => {
      const i = db.recipes.findIndex(r => r.menuItemId === recipe.menuItemId);
      if (i >= 0) db.recipes[i] = recipe; else db.recipes.push(recipe);
    });
  }
};
