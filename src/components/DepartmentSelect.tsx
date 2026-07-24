import React, { useState, useRef, useEffect } from 'react';
import { Building2, Search, Plus, Check, ChevronDown } from 'lucide-react';

export const STANDARD_DEPARTMENTS = [
  'Science',
  'Mathematics',
  'English & Literature',
  'Social Studies & Humanities',
  'Computer Science & IT',
  'Physical Education & Sports',
  'Foreign & Regional Languages',
  'Arts & Performing Arts',
  'Commerce & Economics',
  'Pre-Primary / Kindergarten',
  'Primary Wing Academics',
  'Secondary Wing Academics',
  'Special Education & Counseling',
  'General Academics'
];

interface DepartmentSelectProps {
  value: string;
  onChange: (dept: string) => void;
  className?: string;
  id?: string;
}

export default function DepartmentSelect({
  value,
  onChange,
  className = '',
  id
}: DepartmentSelectProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [customInput, setCustomInput] = useState('');
  const [isAddingCustom, setIsAddingCustom] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  // Close dropdown on outside click
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
        setIsAddingCustom(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const filteredDepts = STANDARD_DEPARTMENTS.filter(d => 
    d.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleSelect = (dept: string) => {
    onChange(dept);
    setIsOpen(false);
    setSearchTerm('');
    setIsAddingCustom(false);
  };

  const handleAddCustom = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (customInput.trim()) {
      onChange(customInput.trim());
      setCustomInput('');
      setIsAddingCustom(false);
      setIsOpen(false);
    }
  };

  return (
    <div className={`relative ${className}`} ref={containerRef}>
      <button
        type="button"
        id={id}
        onClick={() => setIsOpen(!isOpen)}
        className="w-full flex items-center justify-between px-3.5 py-2.5 bg-slate-50 hover:bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all text-left cursor-pointer"
      >
        <span className="flex items-center gap-2 truncate">
          <Building2 className="w-4 h-4 text-slate-400 shrink-0" />
          <span className="truncate">{value || 'Select Department'}</span>
        </span>
        <ChevronDown className={`w-4 h-4 text-slate-400 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
      </button>

      {isOpen && (
        <div className="absolute z-50 mt-1 w-full bg-white border border-slate-200 rounded-2xl shadow-xl p-2 space-y-2 animate-in fade-in zoom-in-95 duration-150 max-h-72 flex flex-col">
          {/* Search bar */}
          <div className="relative shrink-0">
            <Search className="absolute left-3 top-2.5 w-3.5 h-3.5 text-slate-400" />
            <input
              type="text"
              placeholder="Search department..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:bg-white focus:border-blue-500 font-semibold"
              autoFocus
            />
          </div>

          {/* List items */}
          <div className="overflow-y-auto space-y-1 flex-1 pr-1">
            {filteredDepts.map((dept) => {
              const isSelected = value === dept;
              return (
                <button
                  key={dept}
                  type="button"
                  onClick={() => handleSelect(dept)}
                  className={`w-full flex items-center justify-between px-3 py-2 text-xs font-semibold rounded-xl text-left transition-colors cursor-pointer ${
                    isSelected 
                      ? 'bg-blue-50 text-blue-700 font-bold' 
                      : 'text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <span className="truncate">{dept}</span>
                  {isSelected && <Check className="w-3.5 h-3.5 text-blue-600 shrink-0" />}
                </button>
              );
            })}

            {filteredDepts.length === 0 && !isAddingCustom && (
              <div className="p-3 text-center text-xs text-slate-400">
                No matching department found.
              </div>
            )}
          </div>

          {/* Custom Department toggle/input */}
          <div className="pt-2 border-t border-slate-100 shrink-0">
            {!isAddingCustom ? (
              <button
                type="button"
                onClick={() => setIsAddingCustom(true)}
                className="w-full flex items-center justify-center gap-1.5 px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-xl transition-all cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5 text-blue-600" />
                Add Custom Department
              </button>
            ) : (
              <form onSubmit={handleAddCustom} className="flex gap-2">
                <input
                  type="text"
                  placeholder="Type department name..."
                  value={customInput}
                  onChange={(e) => setCustomInput(e.target.value)}
                  className="flex-1 px-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:bg-white focus:border-blue-500 font-bold"
                  autoFocus
                />
                <button
                  type="submit"
                  disabled={!customInput.trim()}
                  className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold transition-all cursor-pointer disabled:opacity-50"
                >
                  Add
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
