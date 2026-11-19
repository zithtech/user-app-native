import React, { useState, useMemo, useEffect } from 'react';
import {
    View,
    Text,
    TextInput,
    TouchableOpacity,
    StyleSheet,
    Modal,
    Pressable,
    SectionList,
    Dimensions,
    KeyboardAvoidingView,
    Platform,
    Image,
    ScrollView,
} from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { ALL_CARS, CarModel, INDIAN_CAR_DATABASE } from '../../../constant/cars';
import { FuelType, TransmissionType, VehicleType } from '../../../enums/trip.enum';
import { hS, mS, vS } from '../../../lib/responsive';
import { useAppTheme } from '../../../hooks/useAppTheme';

const SAVED_VEHICLE_STORAGE_KEY = '@t2drive_user_vehicle';

export interface VehicleSelectionDetails {
    car: CarModel;
    transmission: TransmissionType;
    fuelType: FuelType;
    vehicleNumber?: string;
    vehicleType?: VehicleType;
}

interface SearchableCarPickerProps {
    onSelect: (
        car: CarModel,
        transmission: TransmissionType,
        fuelType?: FuelType,
        vehicleNumber?: string,
        vehicleType?: VehicleType
    ) => void;
    placeholder?: string;
    value?: CarModel | null;
    initialTransmission?: TransmissionType;
    initialFuelType?: FuelType;
    initialVehicleNumber?: string;
    initialVehicleType?: VehicleType;
    hasError?: boolean;
}

const { height: SCREEN_HEIGHT } = Dimensions.get('window');

const BODY_TYPES: { label: string; value: VehicleType }[] = [
    { label: 'Hatchback', value: VehicleType.HATCHBACK },
    { label: 'Sedan', value: VehicleType.SEDAN },
    { label: 'SUV', value: VehicleType.SUV },
    { label: 'MUV', value: VehicleType.MUV },
    { label: 'Luxury', value: VehicleType.LUXURY },
];

const FUEL_TYPES: { label: string; value: FuelType; icon: string }[] = [
    { label: 'Petrol', value: FuelType.PETROL, icon: 'gas-station' },
    { label: 'Diesel', value: FuelType.DIESEL, icon: 'fuel' },
    { label: 'CNG', value: FuelType.CNG, icon: 'fire' },
    { label: 'EV', value: FuelType.ELECTRIC, icon: 'lightning-bolt' },
    { label: 'Hybrid', value: FuelType.HYBRID, icon: 'leaf' },
];

const SearchableCarPicker: React.FC<SearchableCarPickerProps> = ({
    onSelect,
    placeholder,
    value,
    initialTransmission,
    initialFuelType,
    initialVehicleNumber,
    initialVehicleType,
    hasError,
}) => {
    const { colors, isDark } = useAppTheme();
    const [search, setSearch] = useState('');
    const [selectedCar, setSelectedCar] = useState<CarModel | null>(value || null);
    const [transmission, setTransmission] = useState<TransmissionType>(
        initialTransmission || TransmissionType.MANUAL
    );
    const [fuelType, setFuelType] = useState<FuelType>(
        initialFuelType || FuelType.PETROL
    );
    const [vehicleNumber, setVehicleNumber] = useState<string>(
        initialVehicleNumber || ''
    );
    const [vehicleType, setVehicleType] = useState<VehicleType>(
        initialVehicleType || (value ? value.type : VehicleType.SEDAN)
    );
    const [isOpen, setIsOpen] = useState(false);

    // Load previously saved vehicle from AsyncStorage if no value prop provided
    useEffect(() => {
        const loadSavedVehicle = async () => {
            try {
                const raw = await AsyncStorage.getItem(SAVED_VEHICLE_STORAGE_KEY);
                if (raw) {
                    const saved = JSON.parse(raw);
                    if (saved?.brand && saved?.model) {
                        const car: CarModel = {
                            brand: saved.brand,
                            model: saved.model,
                            type: saved.type || VehicleType.SEDAN,
                        };
                        const trans = saved.transmission || TransmissionType.MANUAL;
                        const fuel = saved.fuelType || FuelType.PETROL;
                        const vNum = saved.vehicleNumber || '';
                        const vType = saved.type || car.type;

                        setSelectedCar(car);
                        setTransmission(trans);
                        setFuelType(fuel);
                        setVehicleNumber(vNum);
                        setVehicleType(vType);

                        onSelect(car, trans, fuel, vNum, vType);
                    }
                }
            } catch (e) {
                // Silently fallback on storage error
            }
        };

        if (!value) {
            loadSavedVehicle();
        }
    }, []);

    // Sync external changes
    useEffect(() => {
        if (value) {
            setSelectedCar(value);
            if (!initialVehicleType) {
                setVehicleType(value.type);
            }
        }
        if (initialTransmission) {
            setTransmission(initialTransmission);
        }
        if (initialFuelType) {
            setFuelType(initialFuelType);
        }
        if (initialVehicleNumber !== undefined) {
            setVehicleNumber(initialVehicleNumber);
        }
        if (initialVehicleType) {
            setVehicleType(initialVehicleType);
        }
    }, [value, initialTransmission, initialFuelType, initialVehicleNumber, initialVehicleType]);

    // Save to AsyncStorage
    const persistVehicleDetails = async (
        car: CarModel,
        trans: TransmissionType,
        fuel: FuelType,
        vNum: string,
        vType: VehicleType
    ) => {
        try {
            await AsyncStorage.setItem(
                SAVED_VEHICLE_STORAGE_KEY,
                JSON.stringify({
                    brand: car.brand,
                    model: car.model,
                    type: vType,
                    transmission: trans,
                    fuelType: fuel,
                    vehicleNumber: vNum,
                })
            );
        } catch (e) {
            // Silently fallback on storage error
        }
    };

    // Filter car database
    const filteredSections = useMemo(() => {
        const searchLower = search.toLowerCase();
        const sections: { title: string; data: CarModel[] }[] = [];

        Object.entries(INDIAN_CAR_DATABASE).forEach(([brand, models]) => {
            const BrandModels = models
                .filter(m => m.model.toLowerCase().includes(searchLower) || brand.toLowerCase().includes(searchLower))
                .map(m => ({ brand, model: m.model, type: m.type }));

            if (BrandModels.length > 0) {
                sections.push({ title: brand, data: BrandModels });
            }
        });

        if (search.trim().length > 0) {
            sections.push({
                title: "Custom Vehicle",
                data: [{ brand: "Custom Entry", model: search.trim(), type: VehicleType.CAR }]
            });
        }

        return sections;
    }, [search]);

    const handleSelectCar = (car: CarModel) => {
        setSelectedCar(car);
        setVehicleType(car.type);
        setIsOpen(false);
        onSelect(car, transmission, fuelType, vehicleNumber, car.type);
        persistVehicleDetails(car, transmission, fuelType, vehicleNumber, car.type);
    };

    const handleBodyTypeChange = (type: VehicleType) => {
        setVehicleType(type);
        if (selectedCar) {
            const updatedCar: CarModel = { ...selectedCar, type };
            setSelectedCar(updatedCar);
            onSelect(updatedCar, transmission, fuelType, vehicleNumber, type);
            persistVehicleDetails(updatedCar, transmission, fuelType, vehicleNumber, type);
        }
    };

    const handleTransmissionChange = (type: TransmissionType) => {
        setTransmission(type);
        if (selectedCar) {
            onSelect(selectedCar, type, fuelType, vehicleNumber, vehicleType);
            persistVehicleDetails(selectedCar, type, fuelType, vehicleNumber, vehicleType);
        }
    };

    const handleFuelTypeChange = (type: FuelType) => {
        setFuelType(type);
        if (selectedCar) {
            onSelect(selectedCar, transmission, type, vehicleNumber, vehicleType);
            persistVehicleDetails(selectedCar, transmission, type, vehicleNumber, vehicleType);
        }
    };

    const handleVehicleNumberChange = (num: string) => {
        const upper = num.toUpperCase();
        setVehicleNumber(upper);
        if (selectedCar) {
            onSelect(selectedCar, transmission, fuelType, upper, vehicleType);
            persistVehicleDetails(selectedCar, transmission, fuelType, upper, vehicleType);
        }
    };

    return (
        <View style={styles.outerContainer}>
            {/* Main Selection Area */}
            <View style={[
                styles.inputBox,
                { backgroundColor: colors.card, borderColor: hasError ? '#EF4444' : colors.border }
            ]}>
                {/* 1. Vehicle Brand & Model Selector */}
                <TouchableOpacity
                    activeOpacity={0.7}
                    onPress={() => setIsOpen(true)}
                    style={styles.searchButton}
                >
                    <View style={styles.searchIconOuter}>
                        <Image
                            source={require('../../../assets/png/T2Drive_SearchableCar.png')}
                            style={{ width: mS(80), height: mS(44), resizeMode: 'contain' }}
                        />
                    </View>
                    <View style={styles.searchTextContainer}>
                        <View style={styles.labelRow}>
                            <Text allowFontScaling={true} maxFontSizeMultiplier={1.2} style={[styles.label, { color: colors.secondaryText }]}>
                                VEHICLE
                            </Text>
                            {selectedCar && (
                                <View style={[styles.inlineBadge, { backgroundColor: isDark ? 'rgba(96, 165, 250, 0.15)' : '#EFF6FF' }]}>
                                    <Text allowFontScaling={true} maxFontSizeMultiplier={1.2} style={[styles.inlineBadgeText, { color: colors.primary }]}>
                                        {vehicleType}
                                    </Text>
                                </View>
                            )}
                        </View>
                        <Text
                            allowFontScaling={true}
                            maxFontSizeMultiplier={1.2}
                            numberOfLines={1}
                            style={[styles.value, { color: selectedCar ? colors.text : colors.secondaryText }]}
                        >
                            {selectedCar ? `${selectedCar.brand} ${selectedCar.model}` : (placeholder || "Search for your car (e.g., Hyundai Creta)")}
                        </Text>
                    </View>
                    <MaterialCommunityIcons name="chevron-down" size={mS(22)} color={colors.secondaryText} />
                </TouchableOpacity>

                {/* 2. Vehicle Body Type Selector (Chips) */}
                <View style={[styles.sectionBlock, { borderTopColor: colors.border }]}>
                    <Text allowFontScaling={true} maxFontSizeMultiplier={1.2} style={[styles.sectionSubtitle, { color: colors.secondaryText }]}>
                        BODY TYPE
                    </Text>
                    <ScrollView
                        horizontal
                        showsHorizontalScrollIndicator={false}
                        contentContainerStyle={styles.chipsScrollContent}
                    >
                        {BODY_TYPES.map((bt) => {
                            const isSelected = vehicleType.toLowerCase() === bt.value.toLowerCase();
                            return (
                                <TouchableOpacity
                                    key={bt.value}
                                    onPress={() => handleBodyTypeChange(bt.value)}
                                    style={[
                                        styles.chipTab,
                                        { backgroundColor: isDark ? colors.background : '#F8FAFC', borderColor: colors.border },
                                        isSelected && {
                                            backgroundColor: isDark ? 'rgba(96, 165, 250, 0.18)' : '#EFF6FF',
                                            borderColor: colors.primary,
                                        }
                                    ]}
                                >
                                    <Text
                                        allowFontScaling={true}
                                        maxFontSizeMultiplier={1.2}
                                        style={[
                                            styles.chipText,
                                            { color: colors.secondaryText },
                                            isSelected && { color: colors.primary, fontWeight: '700' }
                                        ]}
                                    >
                                        {bt.label}
                                    </Text>
                                </TouchableOpacity>
                            );
                        })}
                    </ScrollView>
                </View>

                {/* 3. Transmission Selector */}
                <View style={[styles.sectionBlock, { borderTopColor: colors.border }]}>
                    <Text allowFontScaling={true} maxFontSizeMultiplier={1.2} style={[styles.sectionSubtitle, { color: colors.secondaryText }]}>
                        TRANSMISSION
                    </Text>
                    <View style={styles.segmentedRow}>
                        {([TransmissionType.MANUAL, TransmissionType.AUTOMATIC, TransmissionType.SEMI_AUTOMATIC] as TransmissionType[]).map((type) => {
                            const isSelected = transmission === type;
                            return (
                                <TouchableOpacity
                                    key={type}
                                    onPress={() => handleTransmissionChange(type)}
                                    style={[
                                        styles.segmentedTab,
                                        { backgroundColor: isDark ? colors.background : '#F8FAFC', borderColor: colors.border },
                                        isSelected && {
                                            backgroundColor: isDark ? 'rgba(96, 165, 250, 0.18)' : '#EFF6FF',
                                            borderColor: colors.primary,
                                        }
                                    ]}
                                >
                                    <Text
                                        allowFontScaling={true}
                                        maxFontSizeMultiplier={1.2}
                                        numberOfLines={1}
                                        adjustsFontSizeToFit
                                        style={[
                                            styles.segmentedText,
                                            { color: colors.secondaryText },
                                            isSelected && { color: colors.primary, fontWeight: '700' }
                                        ]}
                                    >
                                        {type === TransmissionType.SEMI_AUTOMATIC ? 'SEMI-AUTO' : type}
                                    </Text>
                                </TouchableOpacity>
                            );
                        })}
                    </View>
                </View>

                {/* 4. Fuel Type Selector */}
                <View style={[styles.sectionBlock, { borderTopColor: colors.border }]}>
                    <Text allowFontScaling={true} maxFontSizeMultiplier={1.2} style={[styles.sectionSubtitle, { color: colors.secondaryText }]}>
                        FUEL TYPE
                    </Text>
                    <View style={styles.fuelRow}>
                        {FUEL_TYPES.map((ft) => {
                            const isSelected = fuelType === ft.value;
                            return (
                                <TouchableOpacity
                                    key={ft.value}
                                    onPress={() => handleFuelTypeChange(ft.value)}
                                    style={[
                                        styles.fuelTab,
                                        { backgroundColor: isDark ? colors.background : '#F8FAFC', borderColor: colors.border },
                                        isSelected && {
                                            backgroundColor: isDark ? 'rgba(96, 165, 250, 0.18)' : '#EFF6FF',
                                            borderColor: colors.primary,
                                        }
                                    ]}
                                >
                                    <MaterialCommunityIcons
                                        name={ft.icon}
                                        size={mS(14)}
                                        color={isSelected ? colors.primary : colors.secondaryText}
                                        style={{ marginRight: hS(4) }}
                                    />
                                    <Text
                                        allowFontScaling={true}
                                        maxFontSizeMultiplier={1.2}
                                        numberOfLines={1}
                                        style={[
                                            styles.fuelText,
                                            { color: colors.secondaryText },
                                            isSelected && { color: colors.primary, fontWeight: '700' }
                                        ]}
                                    >
                                        {ft.label}
                                    </Text>
                                </TouchableOpacity>
                            );
                        })}
                    </View>
                </View>

                {/* 5. Car Number Plate Input (Optional) */}
                <View style={[styles.sectionBlock, { borderTopColor: colors.border }]}>
                    <View style={styles.carNumberHeaderRow}>
                        <Text allowFontScaling={true} maxFontSizeMultiplier={1.2} style={[styles.sectionSubtitle, { color: colors.secondaryText }]}>
                            CAR NUMBER
                        </Text>
                        <Text allowFontScaling={true} maxFontSizeMultiplier={1.2} style={[styles.optionalBadge, { color: colors.secondaryText }]}>
                            Optional
                        </Text>
                    </View>

                    <View style={[
                        styles.numberPlateContainer,
                        {
                            backgroundColor: isDark ? colors.background : '#FFFFFF',
                            borderColor: vehicleNumber ? colors.primary : colors.border,
                        }
                    ]}>
                        <View style={styles.indBadge}>
                            <Text style={styles.indText}>IND</Text>
                            <View style={styles.indCircle} />
                        </View>
                        <TextInput
                            style={[styles.numberPlateInput, { color: colors.text }]}
                            placeholder="e.g. TN 01 AB 1234"
                            placeholderTextColor={colors.secondaryText}
                            value={vehicleNumber}
                            onChangeText={handleVehicleNumberChange}
                            autoCapitalize="characters"
                            autoCorrect={false}
                            maxLength={16}
                        />
                        {vehicleNumber.length > 0 && (
                            <TouchableOpacity onPress={() => handleVehicleNumberChange('')} style={{ padding: mS(4) }}>
                                <MaterialCommunityIcons name="close-circle" size={mS(18)} color={colors.secondaryText} />
                            </TouchableOpacity>
                        )}
                    </View>
                    <Text allowFontScaling={true} maxFontSizeMultiplier={1.2} style={[styles.hintText, { color: colors.secondaryText }]}>
                        Helps your driver verify and locate your car easily at pickup
                    </Text>
                </View>
            </View>

            {/* Selection Modal */}
            <Modal
                statusBarTranslucent
                navigationBarTranslucent
                visible={isOpen}
                animationType="slide"
                transparent={true}
                onRequestClose={() => setIsOpen(false)}
            >
                <KeyboardAvoidingView
                    behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
                    style={styles.modalOverlay}
                >
                    <Pressable style={styles.modalBackdrop} onPress={() => setIsOpen(false)} />
                    <View style={[styles.modalContent, { backgroundColor: colors.card }]}>
                        <View style={styles.modalHeader}>
                            <View style={styles.dragHandle} />
                            <Text allowFontScaling={true} maxFontSizeMultiplier={1.2} style={[styles.modalTitle, { color: colors.text }]}>
                                Select Vehicle
                            </Text>

                            <View style={[styles.searchInputContainer, { backgroundColor: isDark ? colors.background : '#F8FAFC', borderColor: colors.border, borderWidth: isDark ? 1 : 0 }]}>
                                <MaterialCommunityIcons name="magnify" size={mS(20)} color={colors.secondaryText} />
                                <TextInput
                                    style={[styles.searchInput, { color: colors.text }]}
                                    placeholder="Search brand or model..."
                                    placeholderTextColor={colors.secondaryText}
                                    value={search}
                                    onChangeText={setSearch}
                                    autoFocus
                                />
                                {search.length > 0 && (
                                    <TouchableOpacity onPress={() => setSearch('')}>
                                        <MaterialCommunityIcons name="close-circle" size={mS(18)} color={colors.secondaryText} />
                                    </TouchableOpacity>
                                )}
                            </View>
                        </View>

                        <SectionList
                            sections={filteredSections}
                            keyExtractor={(item, index) => item.brand + item.model + index}
                            renderItem={({ item }) => (
                                <TouchableOpacity
                                    style={[styles.carItem, { borderBottomColor: colors.border }]}
                                    onPress={() => handleSelectCar(item)}
                                >
                                    <View style={styles.carItemText}>
                                        <Text allowFontScaling={true} maxFontSizeMultiplier={1.2} style={[styles.carModelText, { color: colors.text }]}>
                                            {item.model}
                                        </Text>
                                        <Text allowFontScaling={true} maxFontSizeMultiplier={1.2} style={[styles.carBrandText, { color: colors.secondaryText }]}>
                                            {item.brand}
                                        </Text>
                                    </View>
                                    <View style={[styles.typeBadge, { backgroundColor: colors.iconBox }]}>
                                        <Text allowFontScaling={true} maxFontSizeMultiplier={1.2} style={[styles.typeText, { color: colors.secondaryText }]}>
                                            {item.type}
                                        </Text>
                                    </View>
                                </TouchableOpacity>
                            )}
                            renderSectionHeader={({ section: { title } }) => (
                                <View style={[styles.sectionHeader, { backgroundColor: isDark ? colors.background : '#F1F5F9', borderBottomWidth: isDark ? 1 : 0, borderBottomColor: colors.border }]}>
                                    <Text allowFontScaling={true} maxFontSizeMultiplier={1.2} style={[styles.sectionTitle, { color: colors.secondaryText }]}>
                                        {title}
                                    </Text>
                                </View>
                            )}
                            stickySectionHeadersEnabled={true}
                            contentContainerStyle={styles.listContent}
                            ListEmptyComponent={() => (
                                <View style={styles.emptyContainer}>
                                    <MaterialCommunityIcons name="car-off" size={mS(48)} color={colors.border} />
                                    <Text allowFontScaling={true} maxFontSizeMultiplier={1.2} style={[styles.emptyText, { color: colors.secondaryText }]}>
                                        No cars found
                                    </Text>
                                </View>
                            )}
                        />
                    </View>
                </KeyboardAvoidingView>
            </Modal>
        </View>
    );
};

const styles = StyleSheet.create({
    outerContainer: {
        marginHorizontal: hS(16),
        marginVertical: vS(8),
    },
    inputBox: {
        borderRadius: mS(16),
        borderWidth: 1.5,
        overflow: 'hidden',
        elevation: 2,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05,
        shadowRadius: 10,
    },
    searchButton: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: mS(14),
    },
    searchIconOuter: {
        width: mS(76),
        height: mS(40),
        borderRadius: mS(10),
        backgroundColor: 'transparent',
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: hS(12),
    },
    searchTextContainer: {
        flex: 1,
    },
    labelRow: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: vS(2),
        gap: hS(6),
    },
    label: {
        fontSize: mS(10),
        fontWeight: '800',
        letterSpacing: 0.5,
    },
    inlineBadge: {
        paddingHorizontal: hS(6),
        paddingVertical: vS(1),
        borderRadius: mS(4),
    },
    inlineBadgeText: {
        fontSize: mS(9),
        fontWeight: '700',
        textTransform: 'uppercase',
    },
    value: {
        fontSize: mS(14),
        fontWeight: '700',
    },
    sectionBlock: {
        borderTopWidth: 1,
        paddingHorizontal: hS(12),
        paddingVertical: vS(10),
    },
    sectionSubtitle: {
        fontSize: mS(10),
        fontWeight: '800',
        letterSpacing: 0.5,
        marginBottom: vS(6),
    },
    chipsScrollContent: {
        flexDirection: 'row',
        gap: hS(8),
    },
    chipTab: {
        paddingHorizontal: hS(12),
        paddingVertical: vS(6),
        borderRadius: mS(20),
        borderWidth: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
    chipText: {
        fontSize: mS(11),
        fontWeight: '600',
    },
    segmentedRow: {
        flexDirection: 'row',
        gap: hS(6),
    },
    segmentedTab: {
        flex: 1,
        height: vS(34),
        borderRadius: mS(8),
        justifyContent: 'center',
        alignItems: 'center',
        borderWidth: 1,
    },
    segmentedText: {
        fontSize: mS(12),
        fontWeight: '600',
    },
    fuelRow: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: hS(6),
    },
    fuelTab: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: hS(10),
        paddingVertical: vS(6),
        borderRadius: mS(8),
        borderWidth: 1,
    },
    fuelText: {
        fontSize: mS(11),
        fontWeight: '600',
    },
    carNumberHeaderRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: vS(4),
    },
    optionalBadge: {
        fontSize: mS(10),
        fontWeight: '500',
        fontStyle: 'italic',
    },
    numberPlateContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        borderWidth: 1.5,
        borderRadius: mS(8),
        paddingHorizontal: hS(8),
        height: vS(42),
    },
    indBadge: {
        alignItems: 'center',
        justifyContent: 'center',
        paddingRight: hS(8),
        borderRightWidth: 1,
        borderRightColor: '#CBD5E1',
        marginRight: hS(8),
    },
    indText: {
        fontSize: mS(9),
        fontWeight: '900',
        color: '#1E3A8A',
        letterSpacing: 0.5,
    },
    indCircle: {
        width: mS(6),
        height: mS(6),
        borderRadius: mS(3),
        backgroundColor: '#2563EB',
        marginTop: vS(1),
    },
    numberPlateInput: {
        flex: 1,
        fontSize: mS(13),
        fontWeight: '700',
        letterSpacing: 1,
        paddingVertical: 0,
    },
    hintText: {
        fontSize: mS(10),
        marginTop: vS(4),
        fontStyle: 'italic',
    },
    modalOverlay: {
        flex: 1,
        justifyContent: 'flex-end',
    },
    modalBackdrop: {
        ...StyleSheet.absoluteFillObject,
        backgroundColor: 'rgba(15, 23, 42, 0.5)',
    },
    modalContent: {
        height: SCREEN_HEIGHT * 0.75,
        borderTopLeftRadius: mS(32),
        borderTopRightRadius: mS(32),
        overflow: 'hidden',
    },
    modalHeader: {
        paddingTop: vS(12),
        paddingHorizontal: hS(24),
        paddingBottom: vS(16),
    },
    dragHandle: {
        width: hS(40),
        height: vS(5),
        backgroundColor: '#E2E8F0',
        borderRadius: mS(10),
        alignSelf: 'center',
        marginBottom: vS(16),
    },
    modalTitle: {
        fontSize: mS(20),
        fontWeight: '800',
        marginBottom: vS(16),
    },
    searchInputContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: hS(14),
        height: vS(50),
        borderRadius: mS(14),
        gap: hS(10),
    },
    searchInput: {
        flex: 1,
        fontSize: mS(16),
        fontWeight: '500',
    },
    sectionHeader: {
        paddingHorizontal: hS(24),
        paddingVertical: vS(8),
    },
    sectionTitle: {
        fontSize: mS(12),
        fontWeight: '800',
        letterSpacing: 1,
    },
    carItem: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingVertical: vS(16),
        paddingHorizontal: hS(24),
        borderBottomWidth: 1,
    },
    carItemText: {
        flex: 1,
    },
    carModelText: {
        fontSize: mS(16),
        fontWeight: '600',
    },
    carBrandText: {
        fontSize: mS(13),
        marginTop: vS(2),
    },
    typeBadge: {
        paddingHorizontal: hS(10),
        paddingVertical: vS(4),
        borderRadius: mS(6),
    },
    typeText: {
        fontSize: mS(10),
        fontWeight: '700',
    },
    listContent: {
        paddingBottom: vS(40),
    },
    emptyContainer: {
        alignItems: 'center',
        justifyContent: 'center',
        paddingTop: vS(60),
    },
    emptyText: {
        fontSize: mS(16),
        marginTop: vS(12),
        fontWeight: '500',
    },
});

export default SearchableCarPicker;
