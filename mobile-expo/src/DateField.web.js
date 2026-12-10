import React from 'react';

export default function DateField({ value, onChangeText, style, error }) {
  const today = new Date();
  const maximumDate = [
    today.getFullYear(),
    String(today.getMonth() + 1).padStart(2, '0'),
    String(today.getDate()).padStart(2, '0')
  ].join('-');
  return React.createElement('input', {
    'aria-label': 'Fecha de nacimiento',
    type: 'date',
    value: value || '',
    max: maximumDate,
    onChange: (event) => onChangeText(event.target.value),
    style: {
      ...style,
      minHeight: 44,
      width: '100%',
      boxSizing: 'border-box',
      border: `1px solid ${error ? '#A43636' : '#DCE7E5'}`,
      borderRadius: 9,
      padding: '9px 11px',
      color: '#152A32',
      backgroundColor: '#FBFDFC',
      fontSize: 14,
      fontFamily: 'inherit'
    }
  });
}
