import React, { useState, useMemo } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, Modal, Pressable,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

interface Props {
  value: string;              // 'YYYY-MM-DD' or ''
  onChange: (date: string) => void;
  label?: string;
  placeholder?: string;
  minDate?: string;           // 'YYYY-MM-DD'
  maxDate?: string;
}

function parseDate(str: string): Date | null {
  if (!str || str.length < 10) return null;
  const [y, m, d] = str.split('-').map(Number);
  if (!y || !m || !d) return null;
  return new Date(y, m - 1, d);
}

function toISOString(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function formatDisplay(str: string): string {
  const d = parseDate(str);
  if (!d) return '';
  return d.toLocaleDateString('en-US', { weekday: 'short', month: 'long', day: 'numeric', year: 'numeric' });
}

export default function DatePicker({ value, onChange, label, placeholder = 'Select date', minDate, maxDate }: Props) {
  const today = new Date();
  const initial = parseDate(value) || today;
  const [visible, setVisible] = useState(false);
  const [viewYear, setViewYear] = useState(initial.getFullYear());
  const [viewMonth, setViewMonth] = useState(initial.getMonth());

  const minD = parseDate(minDate || '');
  const maxD = parseDate(maxDate || '');

  const cells = useMemo(() => {
    const firstDay = new Date(viewYear, viewMonth, 1).getDay();
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const grid: (number | null)[] = Array(firstDay).fill(null);
    for (let d = 1; d <= daysInMonth; d++) grid.push(d);
    while (grid.length % 7 !== 0) grid.push(null);
    return grid;
  }, [viewYear, viewMonth]);

  const selected = parseDate(value);

  const isSelected = (day: number) =>
    selected &&
    selected.getFullYear() === viewYear &&
    selected.getMonth() === viewMonth &&
    selected.getDate() === day;

  const isToday = (day: number) =>
    today.getFullYear() === viewYear &&
    today.getMonth() === viewMonth &&
    today.getDate() === day;

  const isDisabled = (day: number) => {
    const d = new Date(viewYear, viewMonth, day);
    if (minD && d < minD) return true;
    if (maxD && d > maxD) return true;
    return false;
  };

  const prevMonth = () => {
    if (viewMonth === 0) { setViewYear(y => y - 1); setViewMonth(11); }
    else setViewMonth(m => m - 1);
  };

  const nextMonth = () => {
    if (viewMonth === 11) { setViewYear(y => y + 1); setViewMonth(0); }
    else setViewMonth(m => m + 1);
  };

  const pick = (day: number) => {
    if (isDisabled(day)) return;
    const d = new Date(viewYear, viewMonth, day);
    onChange(toISOString(d));
    setVisible(false);
  };

  const open = () => {
    const d = parseDate(value) || today;
    setViewYear(d.getFullYear());
    setViewMonth(d.getMonth());
    setVisible(true);
  };

  const rows: (number | null)[][] = [];
  for (let i = 0; i < cells.length; i += 7) rows.push(cells.slice(i, i + 7));

  return (
    <>
      {label && <Text style={styles.label}>{label}</Text>}
      <TouchableOpacity style={styles.trigger} onPress={open} activeOpacity={0.8}>
        <Ionicons name="calendar-outline" size={18} color={value ? '#0066CC' : '#9CA3AF'} />
        <Text style={[styles.triggerText, !value && styles.triggerPlaceholder]}>
          {value ? formatDisplay(value) : placeholder}
        </Text>
        {value ? (
          <TouchableOpacity onPress={() => onChange('')} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
            <Ionicons name="close-circle" size={17} color="#CBD5E1" />
          </TouchableOpacity>
        ) : (
          <Ionicons name="chevron-down" size={16} color="#CBD5E1" />
        )}
      </TouchableOpacity>

      <Modal visible={visible} transparent animationType="fade" onRequestClose={() => setVisible(false)}>
        <Pressable style={styles.overlay} onPress={() => setVisible(false)}>
          <Pressable style={styles.sheet} onPress={e => e.stopPropagation()}>
            {/* Header */}
            <View style={styles.calHeader}>
              <TouchableOpacity style={styles.navBtn} onPress={prevMonth}>
                <Ionicons name="chevron-back" size={20} color="#0066CC" />
              </TouchableOpacity>
              <Text style={styles.monthYear}>{MONTHS[viewMonth]} {viewYear}</Text>
              <TouchableOpacity style={styles.navBtn} onPress={nextMonth}>
                <Ionicons name="chevron-forward" size={20} color="#0066CC" />
              </TouchableOpacity>
            </View>

            {/* Day headers */}
            <View style={styles.dayHeaders}>
              {DAYS.map(d => (
                <Text key={d} style={styles.dayHeader}>{d}</Text>
              ))}
            </View>

            {/* Grid */}
            {rows.map((row, ri) => (
              <View key={ri} style={styles.row}>
                {row.map((day, ci) => {
                  if (!day) return <View key={ci} style={styles.cell} />;
                  const sel = !!isSelected(day);
                  const tod = isToday(day);
                  const dis = isDisabled(day);
                  return (
                    <TouchableOpacity
                      key={ci}
                      style={[
                        styles.cell,
                        sel && styles.cellSelected,
                        !sel && tod && styles.cellToday,
                        dis && styles.cellDisabled,
                      ]}
                      onPress={() => pick(day)}
                      activeOpacity={dis ? 1 : 0.7}
                    >
                      <Text style={[
                        styles.cellText,
                        sel && styles.cellTextSelected,
                        !sel && tod && styles.cellTextToday,
                        dis && styles.cellTextDisabled,
                      ]}>
                        {day}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            ))}

            {/* Footer */}
            <View style={styles.footer}>
              <TouchableOpacity style={styles.todayBtn} onPress={() => {
                onChange(toISOString(today));
                setVisible(false);
              }}>
                <Text style={styles.todayBtnText}>Today</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.cancelBtn} onPress={() => setVisible(false)}>
                <Text style={styles.cancelBtnText}>Cancel</Text>
              </TouchableOpacity>
            </View>
          </Pressable>
        </Pressable>
      </Modal>
    </>
  );
}

const CELL_SIZE = 40;

const styles = StyleSheet.create({
  label: { fontSize: 13, fontWeight: '600', color: '#475569', marginBottom: 8, marginTop: 4 },
  trigger: {
    flexDirection: 'row', alignItems: 'center', gap: 10,
    backgroundColor: 'white', borderWidth: 1, borderColor: '#E2E8F0',
    borderRadius: 10, paddingHorizontal: 14, paddingVertical: 13,
    marginBottom: 16,
  },
  triggerText: { flex: 1, fontSize: 15, color: '#1E293B' },
  triggerPlaceholder: { color: '#9CA3AF' },
  overlay: {
    flex: 1, backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'center', alignItems: 'center',
    paddingHorizontal: 20,
  },
  sheet: {
    backgroundColor: 'white', borderRadius: 20, padding: 20,
    width: '100%', maxWidth: 360,
    shadowColor: '#000', shadowOpacity: 0.2, shadowRadius: 20, elevation: 10,
  },
  calHeader: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    marginBottom: 16,
  },
  navBtn: {
    width: 36, height: 36, borderRadius: 18,
    backgroundColor: '#EFF6FF', justifyContent: 'center', alignItems: 'center',
  },
  monthYear: { fontSize: 17, fontWeight: 'bold', color: '#1E293B' },
  dayHeaders: { flexDirection: 'row', marginBottom: 6 },
  dayHeader: { flex: 1, textAlign: 'center', fontSize: 11, fontWeight: '700', color: '#94A3B8' },
  row: { flexDirection: 'row', marginBottom: 4 },
  cell: {
    flex: 1, height: CELL_SIZE,
    justifyContent: 'center', alignItems: 'center',
    borderRadius: CELL_SIZE / 2,
  },
  cellSelected: { backgroundColor: '#0066CC' },
  cellToday: { backgroundColor: '#EFF6FF', borderWidth: 1.5, borderColor: '#0066CC' },
  cellDisabled: { opacity: 0.3 },
  cellText: { fontSize: 14, fontWeight: '500', color: '#374151' },
  cellTextSelected: { color: 'white', fontWeight: 'bold' },
  cellTextToday: { color: '#0066CC', fontWeight: 'bold' },
  cellTextDisabled: { color: '#9CA3AF' },
  footer: { flexDirection: 'row', justifyContent: 'flex-end', gap: 10, marginTop: 14, paddingTop: 14, borderTopWidth: 1, borderTopColor: '#F1F5F9' },
  todayBtn: { backgroundColor: '#EFF6FF', paddingHorizontal: 18, paddingVertical: 9, borderRadius: 10 },
  todayBtnText: { color: '#0066CC', fontWeight: '700', fontSize: 14 },
  cancelBtn: { backgroundColor: '#F8FAFC', paddingHorizontal: 18, paddingVertical: 9, borderRadius: 10 },
  cancelBtnText: { color: '#64748B', fontWeight: '600', fontSize: 14 },
});
