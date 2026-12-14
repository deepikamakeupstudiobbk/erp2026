import React, { useState } from 'react';
import {
  ArrowLeft,
  UserPlus,
  Users,
  Phone,
  Trash2,
  UserX,
  Crown,
  Upload,
  FileText,
  Eye,
  Download,
  X,
  Camera,
  IdCard,
  Save,
  Pencil,
} from 'lucide-react';
import type { ErpRoute, OwnerProfile, StaffProfile } from '../types/erp';
import {
  loadOwnerProfile,
  loadStaffProfiles,
  processUploadedFile,
  saveOwnerProfile,
  saveStaffProfiles,
} from '../lib/erpStore';
import { AppShell } from '../components/AppShell';

interface ProfilesPageProps {
  onNavigate: (route: ErpRoute) => void;
  onLogout: () => void;
  onNotify: (type: 'success' | 'error' | 'info' | 'warning', text: string) => void;
  onConfirm: (opts: {
    title: string;
    message: string;
    confirmLabel?: string;
    danger?: boolean;
    onConfirm: () => void;
  }) => void;
}

interface PreviewModalState {
  title: string;
  fileName: string;
  dataUrl: string;
}

export const ProfilesPage: React.FC<ProfilesPageProps> = ({
  onNavigate,
  onLogout,
  onNotify,
  onConfirm,
}) => {
  // Studio Owner Profile state
  const [owner, setOwner] = useState<OwnerProfile>(() => loadOwnerProfile());
  const [editingOwner, setEditingOwner] = useState(false);

  // Staff Directory state
  const [staffList, setStaffList] = useState<StaffProfile[]>(() => loadStaffProfiles());
  const [editingStaffId, setEditingStaffId] = useState<number | null>(null);
  const [staffName, setStaffName] = useState('');
  const [staffRole, setStaffRole] = useState('');
  const [staffPhone, setStaffPhone] = useState('');
  const [staffAadhaarNo, setStaffAadhaarNo] = useState('');
  const [staffPhoto, setStaffPhoto] = useState('');
  const [staffAadhaarDoc, setStaffAadhaarDoc] = useState('');
  const [staffAadhaarDocName, setStaffAadhaarDocName] = useState('');
  const [staffDetails, setStaffDetails] = useState('');

  // Document preview modal
  const [previewDoc, setPreviewDoc] = useState<PreviewModalState | null>(null);

  const handleOwnerUpload = async (
    e: React.ChangeEvent<HTMLInputElement>,
    kind: 'photo' | 'aadhaar'
  ) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const processed = await processUploadedFile(file, kind === 'photo' ? 600 : 1100, 'owner');
      const updated: OwnerProfile =
        kind === 'photo'
          ? { ...owner, photo: processed.dataUrl }
          : {
              ...owner,
              aadhaarDoc: processed.dataUrl,
              aadhaarDocName: processed.fileName,
            };
      setOwner(updated);
      saveOwnerProfile(updated);
      onNotify(
        'success',
        kind === 'photo' ? 'Owner photo uploaded' : 'Owner Aadhaar scan uploaded'
      );
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Upload failed');
    }
  };

  const handleSaveOwner = () => {
    if (!owner.ownerName.trim()) {
      onNotify('warning', 'Please enter Studio Owner Name');
      return;
    }
    try {
      saveOwnerProfile(owner);
      setEditingOwner(false);
      onNotify('success', 'Studio Owner profile saved!');
    } catch {
      onNotify('error', 'Storage limit reached. Try uploading a smaller scan file.');
    }
  };

  const handleStaffFileUpload = async (
    e: React.ChangeEvent<HTMLInputElement>,
    kind: 'photo' | 'aadhaar'
  ) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const processed = await processUploadedFile(file, kind === 'photo' ? 600 : 1100, 'staff');
      if (kind === 'photo') {
        setStaffPhoto(processed.dataUrl);
        onNotify('success', 'Employee photo ready');
      } else {
        setStaffAadhaarDoc(processed.dataUrl);
        setStaffAadhaarDocName(processed.fileName);
        onNotify('success', `Aadhaar scan attached (${processed.fileName})`);
      }
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'File upload failed');
    }
  };

  const resetStaffForm = () => {
    setEditingStaffId(null);
    setStaffName('');
    setStaffRole('');
    setStaffPhone('');
    setStaffAadhaarNo('');
    setStaffPhoto('');
    setStaffAadhaarDoc('');
    setStaffAadhaarDocName('');
    setStaffDetails('');
  };

  const addStaff = () => {
    const name = staffName.trim();
    const role = staffRole.trim();
    const phone = staffPhone.trim();

    if (!name || !role || !phone) {
      onNotify('warning', 'Please fill Staff Name, Role, and Mobile Number!');
      return;
    }

    const entry: StaffProfile = {
      id: editingStaffId ?? Date.now(),
      name,
      role,
      phone,
      aadhaarNo: staffAadhaarNo.trim(),
      photo: staffPhoto,
      aadhaarDoc: staffAadhaarDoc,
      aadhaarDocName: staffAadhaarDocName,
      details: staffDetails.trim(),
    };

    const next = editingStaffId
      ? staffList.map((s) => (s.id === editingStaffId ? entry : s))
      : [...staffList, entry];

    try {
      saveStaffProfiles(next);
      setStaffList(next);
      resetStaffForm();
      onNotify(
        'success',
        editingStaffId ? 'Staff Profile Updated!' : 'Staff Profile Added Successfully!'
      );
    } catch {
      onNotify('error', 'Browser storage limit exceeded. Try a smaller image or PDF scan.');
    }
  };

  const startEditStaff = (staff: StaffProfile) => {
    setEditingStaffId(staff.id);
    setStaffName(staff.name);
    setStaffRole(staff.role);
    setStaffPhone(staff.phone);
    setStaffAadhaarNo(staff.aadhaarNo || '');
    setStaffPhoto(staff.photo || '');
    setStaffAadhaarDoc(staff.aadhaarDoc || '');
    setStaffAadhaarDocName(staff.aadhaarDocName || '');
    setStaffDetails(staff.details || '');
  };

  const deleteStaff = (id: number) => {
    onConfirm({
      title: 'Remove Staff Profile',
      message: 'Are you sure you want to remove this staff member?',
      confirmLabel: 'Remove',
      danger: true,
      onConfirm: () => {
        const next = staffList.filter((s) => s.id !== id);
        setStaffList(next);
        saveStaffProfiles(next);
        if (editingStaffId === id) resetStaffForm();
        onNotify('info', 'Staff profile removed');
      },
    });
  };

  return (
    <AppShell
      currentRoute="profiles.html"
      title="Studio Profiles"
      subtitle="Studio Owner, Employee Details & Aadhaar Documents"
      onNavigate={onNavigate}
      onLogout={onLogout}
      headerActions={
        <a
          href="dashboard.html"
          onClick={(e) => {
            e.preventDefault();
            onNavigate('dashboard.html');
          }}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-slate-800/90 hover:bg-slate-700 text-slate-100 border border-slate-700/70 transition-colors whitespace-nowrap"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Dashboard</span>
        </a>
      }
    >
      <div className="space-y-6">
        {/* STUDIO OWNER PROFILE CARD */}
        <section className="erp-surface-gold rounded-2xl p-5 sm:p-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800/80 pb-4 mb-5">
            <div className="flex items-center gap-2.5">
              <Crown className="w-4 h-4 text-[#e5c158]" />
              <h2 className="text-xs font-semibold uppercase tracking-wider text-[#e5c158]">
                Studio Owner Profile
              </h2>
            </div>
            <div className="flex items-center gap-2">
              {!editingOwner ? (
                <button
                  type="button"
                  onClick={() => setEditingOwner(true)}
                  className="px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-slate-800/90 hover:bg-slate-700 text-slate-100 border border-slate-700/70 transition-colors cursor-pointer inline-flex items-center gap-1.5"
                >
                  <Pencil className="w-3.5 h-3.5 text-[#e5c158]" />
                  <span>Edit Owner Details</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleSaveOwner}
                  className="px-4 py-1.5 rounded-lg text-xs font-bold bg-[#d4af37] hover:bg-[#e5c158] text-[#070b14] transition-colors cursor-pointer inline-flex items-center gap-1.5"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>Save Owner Profile</span>
                </button>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
            {/* Owner Photo Upload */}
            <div className="lg:col-span-3 flex items-center gap-4">
              <div className="h-20 w-20 rounded-2xl bg-slate-950/70 border border-[#d4af37]/35 flex items-center justify-center overflow-hidden shrink-0">
                {owner.photo ? (
                  <img
                    src={owner.photo}
                    alt={owner.ownerName}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <span className="font-serif-brand text-2xl font-bold text-[#e5c158]">
                    {(owner.ownerName || 'D').charAt(0).toUpperCase()}
                  </span>
                )}
              </div>
              <div className="space-y-1.5 min-w-0">
                <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-slate-900 hover:bg-slate-800 text-[#e5c158] border border-[#d4af37]/30 cursor-pointer transition-colors">
                  <Camera className="w-3.5 h-3.5" />
                  <span>Upload Photo</span>
                  <input
                    type="file"
                    accept="image/*"
                    hidden
                    onChange={(e) => void handleOwnerUpload(e, 'photo')}
                  />
                </label>
                {owner.aadhaarDoc && (
                  <button
                    type="button"
                    onClick={() =>
                      setPreviewDoc({
                        title: `${owner.ownerName} - Aadhaar Scan`,
                        fileName: owner.aadhaarDocName || 'aadhaar-scan',
                        dataUrl: owner.aadhaarDoc,
                      })
                    }
                    className="block text-[11px] text-emerald-400 hover:text-emerald-300 underline cursor-pointer"
                  >
                    View Owner Aadhaar
                  </button>
                )}
              </div>
            </div>

            {/* Owner Fields */}
            <div className="lg:col-span-9 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
              <div>
                <label htmlFor="ownerProfileName" className="block text-[11px] text-slate-400 mb-1">
                  Studio Owner Name
                </label>
                <input
                  id="ownerProfileName"
                  value={owner.ownerName}
                  readOnly={!editingOwner}
                  onChange={(e) => setOwner({ ...owner, ownerName: e.target.value })}
                  placeholder="Studio Owner Name"
                  className="erp-input text-xs"
                />
              </div>

              <div>
                <label htmlFor="ownerStudioName" className="block text-[11px] text-slate-400 mb-1">
                  Studio Name
                </label>
                <input
                  id="ownerStudioName"
                  value={owner.studioName}
                  readOnly={!editingOwner}
                  onChange={(e) => setOwner({ ...owner, studioName: e.target.value })}
                  placeholder="Studio Name"
                  className="erp-input text-xs"
                />
              </div>

              <div>
                <label htmlFor="ownerPhone" className="block text-[11px] text-slate-400 mb-1">
                  Owner Mobile Number
                </label>
                <input
                  id="ownerPhone"
                  value={owner.phone}
                  readOnly={!editingOwner}
                  onChange={(e) => setOwner({ ...owner, phone: e.target.value })}
                  placeholder="Mobile Number"
                  className="erp-input text-xs font-mono-num"
                />
              </div>

              <div>
                <label htmlFor="ownerAadhaarNo" className="block text-[11px] text-slate-400 mb-1">
                  Owner Aadhaar Number
                </label>
                <input
                  id="ownerAadhaarNo"
                  value={owner.aadhaarNo}
                  readOnly={!editingOwner}
                  onChange={(e) => setOwner({ ...owner, aadhaarNo: e.target.value })}
                  placeholder="12-digit Aadhaar No."
                  className="erp-input text-xs font-mono-num"
                />
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="ownerAddress" className="block text-[11px] text-slate-400 mb-1">
                  Studio Address
                </label>
                <input
                  id="ownerAddress"
                  value={owner.address}
                  readOnly={!editingOwner}
                  onChange={(e) => setOwner({ ...owner, address: e.target.value })}
                  placeholder="Studio Address"
                  className="erp-input text-xs"
                />
              </div>

              <div className="sm:col-span-2 flex items-end">
                <label className="w-full flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl text-xs font-medium bg-slate-950/60 hover:bg-slate-900 text-slate-200 border border-dashed border-[#d4af37]/35 cursor-pointer transition-colors">
                  <Upload className="w-3.5 h-3.5 text-[#e5c158]" />
                  <span className="truncate">
                    {owner.aadhaarDocName
                      ? `Owner Aadhaar: ${owner.aadhaarDocName}`
                      : 'Upload Owner Aadhaar Scan (Image / PDF)'}
                  </span>
                  <input
                    type="file"
                    accept="image/*,application/pdf"
                    hidden
                    onChange={(e) => void handleOwnerUpload(e, 'aadhaar')}
                  />
                </label>
              </div>
            </div>
          </div>
        </section>

        {/* STAFF ADD FORM + STAFF DIRECTORY */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Column 1: Add / Edit Staff */}
          <section className="lg:col-span-5 erp-surface rounded-2xl p-5 space-y-4">
            <div className="border-b border-slate-800/80 pb-3 flex items-center justify-between">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-[#e5c158] flex items-center gap-2">
                <UserPlus className="w-4 h-4" />
                {editingStaffId ? 'Edit Staff / Employee' : 'Add New Staff / Artist'}
              </h3>
              {editingStaffId && (
                <button
                  type="button"
                  onClick={resetStaffForm}
                  className="text-[11px] text-slate-400 hover:text-white cursor-pointer"
                >
                  Cancel Edit
                </button>
              )}
            </div>

            {/* Staff Photo Upload Preview */}
            <div className="flex items-center gap-4 bg-slate-950/40 border border-slate-800/80 rounded-xl p-3">
              <div className="h-16 w-16 rounded-xl bg-slate-900 border border-[#d4af37]/30 flex items-center justify-center overflow-hidden shrink-0">
                {staffPhoto ? (
                  <img src={staffPhoto} alt="Employee preview" className="h-full w-full object-cover" />
                ) : (
                  <Camera className="w-5 h-5 text-slate-500" />
                )}
              </div>
              <div className="space-y-1.5 min-w-0 flex-1">
                <p className="text-xs font-medium text-slate-200">Employee Photo</p>
                <div className="flex items-center gap-2">
                  <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-[#d4af37]/15 hover:bg-[#d4af37]/25 text-[#e5c158] border border-[#d4af37]/30 cursor-pointer transition-colors">
                    <Upload className="w-3.5 h-3.5" />
                    <span>{staffPhoto ? 'Change Photo' : 'Upload Image'}</span>
                    <input
                      type="file"
                      accept="image/*"
                      hidden
                      onChange={(e) => void handleStaffFileUpload(e, 'photo')}
                    />
                  </label>
                  {staffPhoto && (
                    <button
                      type="button"
                      onClick={() => setStaffPhoto('')}
                      className="text-[11px] text-rose-400 hover:text-rose-300 cursor-pointer"
                    >
                      Remove
                    </button>
                  )}
                </div>
              </div>
            </div>

            <div className="space-y-3">
              <div>
                <label htmlFor="staffName" className="block text-xs text-slate-400 mb-1">
                  Staff / Artist Name
                </label>
                <input
                  id="staffName"
                  value={staffName}
                  onChange={(e) => setStaffName(e.target.value)}
                  placeholder="Staff / Artist Name"
                  className="erp-input"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="staffRole" className="block text-xs text-slate-400 mb-1">
                    Role
                  </label>
                  <input
                    id="staffRole"
                    value={staffRole}
                    onChange={(e) => setStaffRole(e.target.value)}
                    placeholder="Role (e.g. Senior Makeup Artist)"
                    className="erp-input"
                  />
                </div>

                <div>
                  <label htmlFor="staffPhone" className="block text-xs text-slate-400 mb-1">
                    Mobile Number
                  </label>
                  <input
                    id="staffPhone"
                    value={staffPhone}
                    onChange={(e) => setStaffPhone(e.target.value)}
                    placeholder="Mobile Number"
                    className="erp-input font-mono-num"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="staffAadhaarNo" className="block text-xs text-slate-400 mb-1">
                  Aadhaar Card Number
                </label>
                <input
                  id="staffAadhaarNo"
                  value={staffAadhaarNo}
                  onChange={(e) => setStaffAadhaarNo(e.target.value)}
                  placeholder="12-digit Aadhaar Number"
                  className="erp-input font-mono-num"
                />
              </div>

              <div>
                <label className="block text-xs text-slate-400 mb-1">
                  Aadhaar Card Scan File (Image / PDF)
                </label>
                <label className="w-full flex items-center justify-between gap-2 py-2.5 px-3.5 rounded-xl text-xs bg-slate-950/60 hover:bg-slate-900 text-slate-200 border border-dashed border-[#d4af37]/35 cursor-pointer transition-colors">
                  <span className="flex items-center gap-2 truncate">
                    <IdCard className="w-4 h-4 text-[#e5c158] shrink-0" />
                    <span className="truncate">
                      {staffAadhaarDocName || 'Scan & Upload Aadhaar Card (JPG, PNG, PDF)'}
                    </span>
                  </span>
                  <span className="text-[11px] font-semibold text-[#e5c158] shrink-0">
                    Browse
                  </span>
                  <input
                    type="file"
                    accept="image/*,application/pdf"
                    capture="environment"
                    hidden
                    onChange={(e) => void handleStaffFileUpload(e, 'aadhaar')}
                  />
                </label>
              </div>

              <div>
                <label htmlFor="staffDetails" className="block text-xs text-slate-400 mb-1">
                  Employee Details / Address
                </label>
                <input
                  id="staffDetails"
                  value={staffDetails}
                  onChange={(e) => setStaffDetails(e.target.value)}
                  placeholder="Address, joining date, or emergency contact"
                  className="erp-input"
                />
              </div>
            </div>

            <button
              type="button"
              onClick={addStaff}
              className="w-full py-2.5 px-4 bg-gradient-to-r from-[#d4af37] to-[#e5c158] hover:from-[#e5c158] hover:to-[#f0d78c] text-[#070b14] font-bold text-xs rounded-xl transition-all cursor-pointer"
            >
              {editingStaffId ? 'Update Staff Profile' : 'Save Staff Profile'}
            </button>
          </section>

          {/* Column 2: Registered Staff Directory */}
          <section className="lg:col-span-7 erp-surface rounded-2xl p-5 flex flex-col">
            <div className="border-b border-slate-800/80 pb-3 mb-4 flex items-center justify-between">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-200 flex items-center gap-2">
                <Users className="w-4 h-4 text-[#e5c158]" />
                Registered Staff Directory
              </h3>
              <span id="staffCount" className="text-xs font-mono-num text-slate-300 font-semibold">
                Total: {staffList.length}
              </span>
            </div>

            <div
              id="staffListContainer"
              className="flex-1 overflow-y-auto erp-scroll space-y-3 max-h-[560px]"
            >
              {staffList.length === 0 ? (
                <div className="py-16 flex flex-col items-center justify-center text-center text-slate-500">
                  <UserX className="w-8 h-8 mb-2 text-slate-600" />
                  <p className="text-xs">
                    No staff members added yet. Use the left panel to add team members.
                  </p>
                </div>
              ) : (
                staffList.map((staff) => (
                  <div
                    key={staff.id}
                    className="bg-slate-950/45 border border-slate-800/80 p-4 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:border-[#d4af37]/30 transition-colors"
                  >
                    <div className="flex items-start gap-3.5 min-w-0">
                      <div className="h-14 w-14 bg-[#d4af37]/12 border border-[#d4af37]/30 rounded-xl flex items-center justify-center text-[#e5c158] font-bold overflow-hidden shrink-0">
                        {staff.photo ? (
                          <img
                            src={staff.photo}
                            alt={staff.name}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <span className="text-lg">{staff.name.charAt(0).toUpperCase()}</span>
                        )}
                      </div>
                      <div className="min-w-0 space-y-1">
                        <h4 className="font-semibold text-sm text-white truncate">
                          {staff.name}
                        </h4>
                        <p className="text-xs text-[#e5c158]/90 font-medium truncate">
                          {staff.role}
                        </p>
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-400 font-mono-num">
                          <span className="inline-flex items-center gap-1">
                            <Phone className="w-3 h-3" />
                            {staff.phone}
                          </span>
                          {staff.aadhaarNo && (
                            <span className="inline-flex items-center gap-1 text-slate-300">
                              <IdCard className="w-3 h-3 text-[#e5c158]" />
                              {staff.aadhaarNo}
                            </span>
                          )}
                        </div>
                        {staff.details && (
                          <p className="text-xs text-slate-400 truncate">{staff.details}</p>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                      {staff.aadhaarDoc && (
                        <button
                          type="button"
                          onClick={() =>
                            setPreviewDoc({
                              title: `${staff.name} - Aadhaar Card Scan`,
                              fileName: staff.aadhaarDocName || `${staff.name}-aadhaar`,
                              dataUrl: staff.aadhaarDoc || '',
                            })
                          }
                          className="px-3 py-1.5 bg-[#d4af37]/12 hover:bg-[#d4af37]/25 text-[#e5c158] rounded-lg border border-[#d4af37]/30 text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer transition-colors"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>Aadhaar Scan</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => startEditStaff(staff)}
                        className="p-2 bg-slate-900 hover:bg-slate-800 text-slate-300 hover:text-[#e5c158] rounded-lg transition-colors border border-slate-800 cursor-pointer"
                        aria-label={`Edit ${staff.name}`}
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteStaff(staff.id)}
                        className="p-2 bg-slate-900 hover:bg-rose-950/60 hover:text-rose-400 text-slate-400 rounded-lg transition-colors border border-slate-800 cursor-pointer"
                        aria-label={`Remove ${staff.name}`}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </section>
        </div>
      </div>

      {/* Aadhaar Document Preview Modal */}
      {previewDoc && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm"
        >
          <div className="w-full max-w-2xl erp-surface-gold rounded-2xl p-5 sm:p-6 space-y-4 erp-enter">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2 min-w-0">
                <FileText className="w-4 h-4 text-[#e5c158] shrink-0" />
                <h3 className="text-sm font-semibold text-white truncate">
                  {previewDoc.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setPreviewDoc(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
                aria-label="Close document preview"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="bg-slate-950/80 border border-slate-800 rounded-xl overflow-hidden flex items-center justify-center max-h-[65vh]">
              {previewDoc.dataUrl.startsWith('data:application/pdf') ||
              previewDoc.fileName.toLowerCase().endsWith('.pdf') ||
              previewDoc.dataUrl.toLowerCase().split('?')[0].endsWith('.pdf') ? (
                <iframe
                  src={previewDoc.dataUrl}
                  title={previewDoc.title}
                  className="w-full h-[60vh] border-0"
                />
              ) : (
                <img
                  src={previewDoc.dataUrl}
                  alt={previewDoc.title}
                  className="max-h-[60vh] w-auto object-contain"
                />
              )}
            </div>

            <div className="flex items-center justify-between gap-3 pt-1">
              <span className="text-xs text-slate-400 truncate">{previewDoc.fileName}</span>
              <a
                href={previewDoc.dataUrl}
                download={previewDoc.fileName}
                className="px-4 py-2 rounded-xl text-xs font-bold bg-[#d4af37] hover:bg-[#e5c158] text-[#070b14] inline-flex items-center gap-1.5 shrink-0"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Download File</span>
              </a>
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
};
