import React, { useState, useEffect } from "react";
import {
    View,
    Platform,
    Modal,
    TouchableOpacity,
    StyleSheet,
    Pressable,
} from "react-native";
import DateTimePicker, { DateTimePickerEvent } from "@react-native-community/datetimepicker";
import Text from "./Text";
import { useAppTheme } from "../hooks/useAppTheme";

export type PickerMode = 'date' | 'time' | 'datetime';

interface DateTimePickerProps {
    value: Date;
    onChange: (date: Date) => void;
    mode: PickerMode;
    isVisible: boolean;
    onClose: () => void;
    minimumDate?: Date;
    maximumDate?: Date;
    title?: string;
}

const DateTimePickerComponent: React.FC<DateTimePickerProps> = ({
    value,
    onChange,
    mode,
    isVisible,
    onClose,
    minimumDate,
    maximumDate,
    title,
}) => {
    const { isDark, colors: appColors } = useAppTheme();

    const getClampedDate = (d: Date) => {
        let safe = d instanceof Date && !isNaN(d.getTime()) ? new Date(d.getTime()) : new Date(2000, 0, 1);
        if (maximumDate && safe > maximumDate) {
            safe = new Date(maximumDate.getTime());
        }
        if (minimumDate && safe < minimumDate) {
            safe = new Date(minimumDate.getTime());
        }
        return safe;
    };

    const initialDate = getClampedDate(value);
    const [iosTempDate, setIosTempDate] = useState<Date>(initialDate);

    useEffect(() => {
        setIosTempDate(getClampedDate(value));
    }, [value, minimumDate, maximumDate]);

    if (!isVisible) {
        return null;
    }

    const handleNativeChange = (event: DateTimePickerEvent, selectedDate?: Date) => {
        let newDate: Date | undefined = undefined;

        if (selectedDate instanceof Date) {
            newDate = selectedDate;
        } else if (event.nativeEvent && typeof event.nativeEvent.timestamp === 'number') {
            newDate = new Date(event.nativeEvent.timestamp);
        }

        if (Platform.OS === 'ios') {
            if (newDate instanceof Date && !isNaN(newDate.getTime())) {
                setIosTempDate(newDate);
            }
            return;
        }

        // --- Android Flow ---
        onClose();
        if (event.type === 'set' && newDate instanceof Date && !isNaN(newDate.getTime())) {
            onChange(newDate);
        }
    };

    const handleIosConfirm = () => {
        onChange(iosTempDate);
        onClose();
    };

    if (Platform.OS === 'ios') {
        return (
            <Modal
                transparent={true}
                animationType="fade"
                visible={isVisible}
                onRequestClose={onClose}
            >
                <View style={styles.iosModalOverlay}>
                    <Pressable style={styles.iosBackdrop} onPress={onClose} />
                    <View style={[styles.iosContainer, { backgroundColor: isDark ? appColors.card : '#FFFFFF' }]}>
                        <View style={[styles.iosHeader, { borderBottomColor: isDark ? 'rgba(255,255,255,0.1)' : '#F3F4F6' }]}>
                            <Text allowFontScaling={true} maxFontSizeMultiplier={1.2} style={[styles.iosTitle, { color: appColors.text }]}>
                                {title || (mode === 'date' ? 'Date of Birth' : 'Select Time')}
                            </Text>
                            <TouchableOpacity onPress={handleIosConfirm}>
                                <Text allowFontScaling={true} maxFontSizeMultiplier={1.2} style={[styles.iosDoneText, { color: appColors.primary }]}>Done</Text>
                            </TouchableOpacity>
                        </View>
                        <DateTimePicker
                            testID="dateTimePicker"
                            value={iosTempDate}
                            mode={mode}
                            display="spinner"
                            onChange={handleNativeChange}
                            minimumDate={minimumDate}
                            maximumDate={maximumDate}
                            textColor={appColors.text}
                            themeVariant={isDark ? "dark" : "light"}
                            style={{ height: 200, width: '100%' }}
                        />
                    </View>
                </View>
            </Modal>
        );
    }

    // Android default Material DatePicker / TimePicker
    return (
        <DateTimePicker
            testID="dateTimePicker"
            value={initialDate}
            mode={mode}
            display="default"
            onChange={handleNativeChange}
            minimumDate={minimumDate}
            maximumDate={maximumDate}
        />
    );
};

const styles = StyleSheet.create({
    iosModalOverlay: {
        flex: 1,
        justifyContent: 'flex-end',
        backgroundColor: 'rgba(0, 0, 0, 0.4)',
    },
    iosBackdrop: {
        flex: 1,
    },
    iosContainer: {
        borderTopLeftRadius: 20,
        borderTopRightRadius: 20,
        paddingBottom: 28,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: -4 },
        shadowOpacity: 0.15,
        shadowRadius: 10,
        elevation: 10,
    },
    iosHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: 20,
        paddingVertical: 14,
        borderBottomWidth: 1,
    },
    iosDoneText: {
        fontSize: 16,
        fontWeight: '700',
    },
    iosTitle: {
        fontSize: 16,
        fontWeight: '700',
    },
});

export default DateTimePickerComponent;
