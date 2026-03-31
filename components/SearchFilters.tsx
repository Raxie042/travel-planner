import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ScrollView } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

const filters = [
  { id: 'all', label: 'All' },
  { id: 'beach', label: 'Beach' },
  { id: 'city', label: 'City' },
  { id: 'nature', label: 'Nature' },
  { id: 'family', label: 'Family' },
  { id: 'romance', label: 'Romance' },
  { id: 'adventure', label: 'Adventure' },
];

export default function SearchFilters({ selected, onSelect }: { selected: string; onSelect: (id: string) => void }) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.container}>
      <TouchableOpacity style={styles.filterButton}>
        <Ionicons name="options" size={18} color="#1A1A1A" />
        <Text style={styles.filterText}>Filters</Text>
      </TouchableOpacity>

      {filters.map((filter) => {
        const active = selected === filter.id;
        return (
          <TouchableOpacity
            key={filter.id}
            style={[styles.chip, active && styles.chipActive]}
            onPress={() => onSelect(filter.id)}
          >
            <Text style={[styles.chipText, active && styles.chipTextActive]}>{filter.label}</Text>
          </TouchableOpacity>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    alignItems: 'center',
    gap: 8,
  },
  filterButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#F3F4F6',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
  },
  filterText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1A1A1A',
  },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: '#F7F7FB',
    borderWidth: 1,
    borderColor: '#E7E7EF',
  },
  chipActive: {
    backgroundColor: '#0A84FF',
    borderColor: '#0A84FF',
  },
  chipText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#3B3B3B',
  },
  chipTextActive: {
    color: '#fff',
  },
});
