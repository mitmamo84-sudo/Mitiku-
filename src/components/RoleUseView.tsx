import React, { useState } from 'react';
import { Plus, Save, ShieldCheck, Trash2, Users } from 'lucide-react';
import {
  getDefaultRoleUseMatrix,
  type AppSettings,
  type RoleUseEntry,
} from '../types';

interface RoleUseViewProps {
  settings: AppSettings;
  isAdmin: boolean;
  onSaveRolePermissions: (roles: RoleUseEntry[]) => Promise<void>;
}

const ALL_MODULE_LABELS: { id: string; label: string }[] = [
  { id: 'gradebook', label: 'Gabatee Qabxii (Gradebook)' },
  { id: 'profile_edit', label: 'Profile Edit (Bakka Tokkotti Sirreessi)' },
  { id: 'edit_all', label: 'Edit All (Hundumaa Sirreessi)' },
  { id: 'nid', label: 'NID (National ID Scan & Attendance)' },
  { id: 'record_event', label: 'Record Event (Inside/Outside/Security)' },
  { id: 'app_enter', label: 'App Enter (Security Guard & Unblock)' },
  { id: 'all_history', label: 'All History (Text & Voice Chats)' },
  { id: 'roster', label: 'Roster (Dhiira/Dhalaa & Amala)' },
  { id: 'qaccessa', label: 'Qaccessa (Pass/Fail & Custom Query)' },
  { id: 'transfer', label: 'Transfer Sheet (60/40/100)' },
  { id: 'categories', label: 'Addaan Baasuu & Excel' },
  { id: 'certificates', label: 'The end Certificate' },
  { id: 'stories', label: 'Student Story (National ID)' },
  { id: 'registration', label: 'Registration Student (Galmee Barataa Guutuu)' },
  { id: 'curriculum', label: 'Sadarkaa Barnootaa (KG–Doctorate / PhD)' },
  { id: 'attendance', label: 'Hirmaannaa Online' },
  { id: 'teachers', label: 'Barsiisota & Baay\'ina' },
  { id: 'status', label: 'Status' },
  { id: 'chat', label: 'Chatti (Text & Voice)' },
  { id: 'reports', label: 'Komii / Dogongora' },
  { id: 'credentials', label: 'Eenyummaa & Password' },
  { id: 'store_user', label: 'Store User (NID & Password Registry)' },
  { id: 'labirar', label: 'Labirar (Kitaabota Hindi & Video)' },
  { id: 'funny', label: 'Funny (TikTok, Gemini, ChatGPT & Social)' },
  { id: 'nete', label: 'Nete (Colorful Notes)' },
  { id: 'use', label: 'Use (Mirga Fayyadamtootaa)' },
  { id: 'bank', label: 'Bank Account & Tele Birr' },
  { id: 'source', label: 'Source (Caasaa Program Winner Country)' },
  { id: 'security', label: 'Security (Eegumsa Nageenyaa)' },
  { id: 'system', label: 'System (Offline Sync & Backup)' },
  { id: 'app', label: 'App (PWA & Multi-Language)' },
  { id: 'link', label: 'Link (Active URL & Copy Share)' },
  { id: 'protocol', label: 'Protocol & Audit (Galmee Hojii)' },
  { id: 'calendar', label: 'Kalendarii & Beeksisa (Calendar)' },
  { id: 'sufficient', label: 'Sufficient (Gahumsa Barsiisaa & Farra-Corruption)' },
  { id: 'update', label: 'Update (App Haaromsi & Auto-Sync)' },
  { id: 'about', label: 'About (Seenaa, Abbaa & Qajeelfama)' },
  { id: 'settings', label: 'Setting' },
];

export const RoleUseView: React.FC<RoleUseViewProps> = ({
  settings,
  isAdmin,
  onSaveRolePermissions,
}) => {
  const [roles, setRoles] = useState<RoleUseEntry[]>(
    settings.rolePermissions && settings.rolePermissions.length > 0
      ? settings.rolePermissions
      : getDefaultRoleUseMatrix()
  );
  const [saving, setSaving] = useState(false);

  // Add custom user group/role state (Admin)
  const [newRoleOm, setNewRoleOm] = useState('');
  const [newRoleEn, setNewRoleEn] = useState('');
  const [newRoleDesc, setNewRoleDesc] = useState('');
  const [newCanEdit, setNewCanEdit] = useState(false);

  const toggleModule = (roleId: string, modId: string) => {
    if (!isAdmin || roleId === 'role-admin') return;
    setRoles((prev) =>
      prev.map((r) => {
        if (r.id !== roleId) return r;
        const exists = r.modules.includes(modId);
        return {
          ...r,
          modules: exists ? r.modules.filter((m) => m !== modId) : [...r.modules, modId],
        };
      })
    );
  };

  const toggleCanEdit = (roleId: string) => {
    if (!isAdmin || roleId === 'role-admin') return;
    setRoles((prev) =>
      prev.map((r) => (r.id === roleId ? { ...r, canEdit: !r.canEdit } : r))
    );
  };

  const handleAddRole = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAdmin || !newRoleOm.trim()) return;
    const item: RoleUseEntry = {
      id: `role-custom-${Date.now()}`,
      roleNameOm: newRoleOm.trim(),
      roleNameEn: newRoleEn.trim() || newRoleOm.trim(),
      description:
        newRoleDesc.trim() ||
        'Garee fayyadamtootaa haaraa Bulchaan (Admin) dabalame.',
      isSystem: false,
      canEdit: newCanEdit,
      modules: ['labirar', 'stories'],
    };
    setRoles((prev) => [...prev, item]);
    setNewRoleOm('');
    setNewRoleEn('');
    setNewRoleDesc('');
    setNewCanEdit(false);
  };

  const handleRemoveCustomRole = (roleId: string) => {
    if (!isAdmin) return;
    setRoles((prev) => prev.filter((r) => r.id !== roleId || r.isSystem));
  };

  const handleSave = async () => {
    if (!isAdmin) return;
    setSaving(true);
    try {
      await onSaveRolePermissions(roles);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="font-display text-lg font-bold text-slate-900 flex items-center gap-2">
            <Users className="w-5 h-5 text-emerald-700" />
            <span>Use — Kan Barataan, Barsiisaan, Bulchaan &amp; Namoonni Biroon Fayyadaman</span>
          </h2>
          <p className="text-xs text-slate-600 mt-1">
            Bulchaan (Admin) waan hundumaa to&apos;ata (All Access). Bakka kanatti kan barataan, barsiisaan, maatiin fi namoonni biroon fayyadamuu qaban sirriitti tarreeffameera; Admin gahee haaraa add gochuu ni danda&apos;a.
          </p>
        </div>
        {isAdmin && (
          <button
            type="button"
            disabled={saving}
            onClick={handleSave}
            className="px-5 py-2.5 bg-emerald-700 hover:bg-emerald-800 disabled:opacity-50 text-white text-xs font-bold rounded-lg flex items-center gap-2 cursor-pointer"
          >
            <Save className="w-4 h-4" />
            <span>{saving ? 'Olkaa\'aa jira...' : 'Save Use Matrix (Olkaa\'i)'}</span>
          </button>
        )}
      </div>

      {/* Role Cards & Module Checklists */}
      <div className="space-y-4">
        {roles.map((role) => {
          const isOwner = role.id === 'role-admin';
          return (
            <div
              key={role.id}
              className={`bg-white border rounded-xl p-6 space-y-4 ${
                isOwner ? 'border-emerald-300' : 'border-slate-200'
              }`}
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    {isOwner ? (
                      <ShieldCheck className="w-4 h-4 text-emerald-700" />
                    ) : (
                      <Users className="w-4 h-4 text-slate-600" />
                    )}
                    <h3 className="font-display text-base font-bold text-slate-900">
                      {role.roleNameOm} · <span className="text-slate-500 font-normal">{role.roleNameEn}</span>
                    </h3>
                  </div>
                  <p className="text-xs text-slate-600 mt-1">{role.description}</p>
                </div>

                <div className="flex items-center gap-3">
                  {isOwner ? (
                    <span className="text-xs font-bold text-emerald-700 flex items-center gap-1">
                      <ShieldCheck className="w-3.5 h-3.5" />
                      <span>Full Owner · 0 ETB Free (100% Hunda To&apos;ata)</span>
                    </span>
                  ) : (
                    <>
                      <label className="flex items-center gap-1.5 text-xs font-medium text-slate-700 cursor-pointer">
                        <input
                          type="checkbox"
                          disabled={!isAdmin}
                          checked={role.canEdit}
                          onChange={() => toggleCanEdit(role.id)}
                          className="rounded border-slate-300 text-emerald-700"
                        />
                        <span>Edit Gochuu Danda&apos;a (200 ETB Rule)</span>
                      </label>
                      {isAdmin && !role.isSystem && (
                        <button
                          type="button"
                          onClick={() => handleRemoveCustomRole(role.id)}
                          className="text-red-600 hover:text-red-700 p-1 cursor-pointer"
                          title="Haqi"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2 pt-3 border-t border-slate-100">
                {ALL_MODULE_LABELS.map((mod) => {
                  const enabled = isOwner || role.modules.includes(mod.id);
                  return (
                    <label
                      key={mod.id}
                      className={`px-2.5 py-2 rounded-lg border text-xs flex items-center gap-2 ${
                        enabled
                          ? 'bg-emerald-50/70 border-emerald-200 text-emerald-900 font-medium'
                          : 'bg-slate-50 border-slate-200 text-slate-500'
                      } ${isAdmin && !isOwner ? 'cursor-pointer' : 'cursor-default'}`}
                    >
                      <input
                        type="checkbox"
                        disabled={!isAdmin || isOwner}
                        checked={enabled}
                        onChange={() => toggleModule(role.id, mod.id)}
                        className="rounded border-slate-300 text-emerald-700"
                      />
                      <span className="truncate">{mod.label}</span>
                    </label>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>

      {/* Admin Add Additional Role */}
      {isAdmin && (
        <form
          onSubmit={handleAddRole}
          className="bg-white border border-slate-200 rounded-xl p-6 space-y-4"
        >
          <div className="text-sm font-bold text-slate-900 flex items-center gap-2">
            <Plus className="w-4 h-4 text-emerald-700" />
            <span>+ Fayyadamaa / Gahee Biroo Dabali (Admin Add Role)</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            <input
              type="text"
              value={newRoleOm}
              onChange={(e) => setNewRoleOm(e.target.value)}
              placeholder="Maqaa Gahee (Fkn: Daayirektara / Supervisor) *"
              className="px-3 py-2 border border-slate-300 rounded-lg"
              required
            />
            <input
              type="text"
              value={newRoleEn}
              onChange={(e) => setNewRoleEn(e.target.value)}
              placeholder="English Role Name"
              className="px-3 py-2 border border-slate-300 rounded-lg"
            />
            <label className="flex items-center gap-2 px-3 py-2 border border-slate-200 rounded-lg bg-slate-50 cursor-pointer">
              <input
                type="checkbox"
                checked={newCanEdit}
                onChange={(e) => setNewCanEdit(e.target.checked)}
                className="rounded border-slate-300 text-emerald-700"
              />
              <span>Hayyama Edit Qaba</span>
            </label>
          </div>
          <input
            type="text"
            value={newRoleDesc}
            onChange={(e) => setNewRoleDesc(e.target.value)}
            placeholder="Ibsa waan isaan fayyadamanii..."
            className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
          />
          <button
            type="submit"
            className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold rounded-lg cursor-pointer"
          >
            + Garee Fayyadamaa Dabali (Ergaa Save Cuqaasi)
          </button>
        </form>
      )}
    </div>
  );
};
