import { View, Platform, Alert, ToastAndroid, Modal, TouchableOpacity, StyleSheet } from "react-native";
import DateTimePicker, { DateTimePickerEvent } from "@react-native-community/datetimepicker";
import React, { useState, useEffect } from "react";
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
}

const DateTimePickerComponent: React.FC<DateTimePickerProps> = ({
    value,
    onChange,
    mode,
    isVisible,
    onClose,
    minimumDate,
    maximumDate
}) => {
    const { isDark } = useAppTheme();

    // Defensively clamp value within [minimumDate, maximumDate]
    const getClampedDate = (d: Date) => {
        let safe = d instanceof Date && !isNaN(d.getTime()) ? new Date(d.getTime()) : new Date();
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
        if (event.type === 'set' && newDate instanceof Date && !isNaN(newDate.getTime())) {
            const now = new Date();
            const absoluteMinimumTime = new Date(now.getTime());
            absoluteMinimumTime.setMinutes(now.getMinutes() + 30);

            const selectedDateIsToday = initialDate.toDateString() === now.toDateString();
            const isTimeMode = mode === 'time';

            const combinedDateTime = new Date(initialDate);
            combinedDateTime.setHours(newDate.getHours(), newDate.getMinutes(), 0, 0);

            if (selectedDateIsToday && isTimeMode && combinedDateTime.getTime() < absoluteMinimumTime.getTime()) {
                Alert.alert("Invalid Time", "Please select a time at least 30 minutes from now.");
            } else {
                onChange(newDate);
            }
        } else if (event.type === 'dismissed') {
            // Dismissed by user
        } else {
            if (Platform.OS === 'android') {
                ToastAndroid.show('Something Went Wrong! Please try again.', ToastAndroid.SHORT);
            }
        }

        onClose();
    };

    const handleIosConfirm = () => {
        const now = new Date();
        const absoluteMinimumTime = new Date(now.getTime());
        absoluteMinimumTime.setMinutes(now.getMinutes() + 30);

        const selectedDateIsToday = iosTempDate.toDateString() === now.toDateString();
        const isTimeMode = mode === 'time';

        if (selectedDateIsToday && isTimeMode && iosTempDate.getTime() < absoluteMinimumTime.getTime()) {
            Alert.alert("Invalid Time", "Please select a time at least 30 minutes from now.");
            return;
        }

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
                    <TouchableOpacity style={styles.iosBackdrop} activeOpacity={1} onPress={onClose} />
                    <View style={[styles.iosContainer, { backgroundColor: isDark ? '#1E293B' : '#FFFFFF' }]}>
                        <View style={[styles.iosHeader, { borderBottomColor: isDark ? '#334155' : '#E2E8F0' }]}>
                            <TouchableOpacity onPress={onClose} style={styles.iosBtn}>
                                <Text allowFontScaling={true} maxFontSizeMultiplier={1.2} style={styles.iosCancelText}>Cancel</Text>
                            </TouchableOpacity>
                            <Text allowFontScaling={true} maxFontSizeMultiplier={1.2} style={[styles.iosTitle, { color: isDark ? '#FFFFFF' : '#0F172A' }]}>
                                {mode === 'date' ? 'Select Date' : 'Select Time'}
                            </Text>
                            <TouchableOpacity onPress={handleIosConfirm} style={styles.iosBtn}>
                                <Text allowFontScaling={true} maxFontSizeMultiplier={1.2} style={styles.iosDoneText}>Done</Text>
                            </TouchableOpacity>
                        </View>
                        <DateTimePicker
                            testID="dateTimePicker"
                            value={iosTempDate}
                            mode={mode}
                            is24Hour={false}
                            display="spinner"
                            onChange={handleNativeChange}
                            minimumDate={minimumDate}
                            maximumDate={maximumDate}
                            themeVariant={isDark ? "dark" : "light"}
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
            is24Hour={false}
            display="default"
            onChange={handleNativeChange}
            minimumDate={minimumDate}
            maximumDate={maximumDate}
            themeVariant={isDark ? "dark" : "light"}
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
    iosBtn: {
        paddingVertical: 4,
        paddingHorizontal: 8,
    },
    iosCancelText: {
        fontSize: 16,
        color: '#EF4444',
        fontWeight: '600',
    },
    iosDoneText: {
        fontSize: 16,
        color: '#0B3370',
        fontWeight: '700',
    },
    iosTitle: {
        fontSize: 16,
        fontWeight: '700',
    },
});

export default DateTimePickerComponent;
