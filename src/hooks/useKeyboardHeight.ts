import { useEffect, useState } from 'react';
import { Keyboard, Platform } from 'react-native';

/** A bottom sheet is not moved by the keyboard on Android, so it makes this much room itself. A floating one can report less than 0. */
export const useKeyboardHeight = () => {
  const [height, setHeight] = useState(0);
  useEffect(() => {
    const ios = Platform.OS === 'ios';
    const shown = Keyboard.addListener(ios ? 'keyboardWillShow' : 'keyboardDidShow', event => setHeight(Math.max(0, event.endCoordinates.height)));
    const hidden = Keyboard.addListener(ios ? 'keyboardWillHide' : 'keyboardDidHide', () => setHeight(0));
    return () => {
      shown.remove();
      hidden.remove();
    };
  }, []);
  return height;
};
