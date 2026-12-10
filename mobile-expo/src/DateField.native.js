import React, { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';

function localDate(value) {
  if (!value) return new Date(2000, 0, 1, 12);
  const [year, month, day] = value.split('-').map(Number);
  return new Date(year, month - 1, day, 12);
}

function dateValue(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export default function DateField({ value, onChangeText, style, error }) {
  const [visible, setVisible] = useState(false);

  return (
    <View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Elegir fecha de nacimiento"
        onPress={() => setVisible(true)}
        style={[style, error && { borderColor: '#A43636' }]}
      >
        <Text style={{ color: value ? '#152A32' : '#8b9bb1', fontSize: 14 }}>
          {value || 'Selecciona la fecha'}
        </Text>
      </Pressable>
      {visible ? (
        <DateTimePicker
          value={localDate(value)}
          mode="date"
          display="default"
          maximumDate={new Date()}
          onChange={(event, selectedDate) => {
            setVisible(false);
            if (event.type === 'set' && selectedDate) onChangeText(dateValue(selectedDate));
          }}
        />
      ) : null}
    </View>
  );
}
