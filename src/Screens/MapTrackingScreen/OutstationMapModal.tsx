import React, { useState, useRef, useMemo, useEffect } from 'react';
import {
    Modal,
    View,
    Text,
    TextInput,
    TouchableOpacity,
    StyleSheet,
    Platform,
    ScrollView,
    Animated,
    Dimensions,
} from 'react-native';
import MapView, { Marker, PROVIDER_GOOGLE, Region } from 'react-native-maps';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { useAppTheme } from '../../hooks/useAppTheme';
import { darkMapStyle } from '../../constant/colors';
import { hS, vS, mS } from '../../lib/responsive';
import { useGetOutstationLocationsQuery } from '../../service/userApi';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

export interface OutstationDestinationItem {
    id: string;
    name: string;
    state: string;
    lat: number;
    lng: number;
    distanceHint: string;
    icon: string;
    category: 'hill-station' | 'coastal' | 'heritage' | 'pilgrimage' | 'metro' | 'nature';
    isActive?: boolean;
    popularityRank?: number;
}

// Master fallback list (52 curated locations across India)
export const DEFAULT_OUTSTATION_DESTINATIONS: OutstationDestinationItem[] = [
    // Hill Stations
    { id: 'ooty', name: 'Ooty', state: 'Tamil Nadu', lat: 11.4102, lng: 76.6950, distanceHint: '~270 km', icon: 'pine-tree', category: 'hill-station' },
    { id: 'kodaikanal', name: 'Kodaikanal', state: 'Tamil Nadu', lat: 10.2381, lng: 77.4892, distanceHint: '~460 km', icon: 'pine-tree', category: 'hill-station' },
    { id: 'munnar', name: 'Munnar', state: 'Kerala', lat: 10.0889, lng: 77.0595, distanceHint: '~480 km', icon: 'pine-tree', category: 'hill-station' },
    { id: 'coorg', name: 'Coorg', state: 'Karnataka', lat: 12.3375, lng: 75.8069, distanceHint: '~250 km', icon: 'pine-tree', category: 'hill-station' },
    { id: 'chikmagalur', name: 'Chikmagalur', state: 'Karnataka', lat: 13.3161, lng: 75.7720, distanceHint: '~240 km', icon: 'pine-tree', category: 'hill-station' },
    { id: 'wayanad', name: 'Wayanad', state: 'Kerala', lat: 11.6854, lng: 76.1320, distanceHint: '~280 km', icon: 'pine-tree', category: 'hill-station' },
    { id: 'yelagiri', name: 'Yelagiri', state: 'Tamil Nadu', lat: 12.5810, lng: 78.6360, distanceHint: '~230 km', icon: 'pine-tree', category: 'hill-station' },
    { id: 'yercaud', name: 'Yercaud', state: 'Tamil Nadu', lat: 11.7750, lng: 78.2050, distanceHint: '~360 km', icon: 'pine-tree', category: 'hill-station' },
    { id: 'nandi-hills', name: 'Nandi Hills', state: 'Karnataka', lat: 13.3702, lng: 77.6835, distanceHint: '~60 km', icon: 'pine-tree', category: 'hill-station' },
    { id: 'shimla', name: 'Shimla', state: 'Himachal Pradesh', lat: 31.1048, lng: 77.1734, distanceHint: '~2200 km', icon: 'pine-tree', category: 'hill-station' },
    { id: 'manali', name: 'Manali', state: 'Himachal Pradesh', lat: 32.2396, lng: 77.1887, distanceHint: '~2300 km', icon: 'pine-tree', category: 'hill-station' },
    { id: 'mussoorie', name: 'Mussoorie', state: 'Uttarakhand', lat: 30.4598, lng: 78.0644, distanceHint: '~2250 km', icon: 'pine-tree', category: 'hill-station' },
    { id: 'nainital', name: 'Nainital', state: 'Uttarakhand', lat: 29.3919, lng: 79.4542, distanceHint: '~2200 km', icon: 'pine-tree', category: 'hill-station' },

    // Coastal
    { id: 'pondicherry', name: 'Pondicherry', state: 'Puducherry', lat: 11.9416, lng: 79.8083, distanceHint: '~150 km', icon: 'beach', category: 'coastal' },
    { id: 'goa', name: 'Goa', state: 'Goa', lat: 15.2993, lng: 74.1240, distanceHint: '~560 km', icon: 'beach', category: 'coastal' },
    { id: 'kanyakumari', name: 'Kanyakumari', state: 'Tamil Nadu', lat: 8.0883, lng: 77.5385, distanceHint: '~700 km', icon: 'beach', category: 'coastal' },
    { id: 'vizag', name: 'Visakhapatnam', state: 'Andhra Pradesh', lat: 17.6868, lng: 83.2185, distanceHint: '~800 km', icon: 'beach', category: 'coastal' },
    { id: 'alleppey', name: 'Alleppey', state: 'Kerala', lat: 9.4981, lng: 76.3388, distanceHint: '~640 km', icon: 'beach', category: 'coastal' },
    { id: 'kovalam', name: 'Kovalam', state: 'Kerala', lat: 8.3988, lng: 76.9780, distanceHint: '~720 km', icon: 'beach', category: 'coastal' },
    { id: 'varkala', name: 'Varkala', state: 'Kerala', lat: 8.7379, lng: 76.7163, distanceHint: '~690 km', icon: 'beach', category: 'coastal' },
    { id: 'gokarna', name: 'Gokarna', state: 'Karnataka', lat: 14.5479, lng: 74.3188, distanceHint: '~480 km', icon: 'beach', category: 'coastal' },

    // Heritage & Culture
    { id: 'mysore', name: 'Mysore', state: 'Karnataka', lat: 12.2958, lng: 76.6394, distanceHint: '~150 km', icon: 'castle', category: 'heritage' },
    { id: 'hampi', name: 'Hampi', state: 'Karnataka', lat: 15.3350, lng: 76.4600, distanceHint: '~340 km', icon: 'castle', category: 'heritage' },
    { id: 'madurai', name: 'Madurai', state: 'Tamil Nadu', lat: 9.9252, lng: 78.1198, distanceHint: '~460 km', icon: 'castle', category: 'heritage' },
    { id: 'thanjavur', name: 'Thanjavur', state: 'Tamil Nadu', lat: 10.7870, lng: 79.1378, distanceHint: '~340 km', icon: 'castle', category: 'heritage' },
    { id: 'mahabalipuram', name: 'Mahabalipuram', state: 'Tamil Nadu', lat: 12.6269, lng: 80.1927, distanceHint: '~60 km', icon: 'castle', category: 'heritage' },
    { id: 'agra', name: 'Agra', state: 'Uttar Pradesh', lat: 27.1767, lng: 78.0081, distanceHint: '~2000 km', icon: 'castle', category: 'heritage' },
    { id: 'jaipur', name: 'Jaipur', state: 'Rajasthan', lat: 26.9124, lng: 75.7873, distanceHint: '~1900 km', icon: 'castle', category: 'heritage' },
    { id: 'udaipur', name: 'Udaipur', state: 'Rajasthan', lat: 24.5854, lng: 73.7125, distanceHint: '~1800 km', icon: 'castle', category: 'heritage' },

    // Pilgrimage
    { id: 'tirupati', name: 'Tirupati', state: 'Andhra Pradesh', lat: 13.6288, lng: 79.4192, distanceHint: '~140 km', icon: 'temple-hindu', category: 'pilgrimage' },
    { id: 'rameswaram', name: 'Rameswaram', state: 'Tamil Nadu', lat: 9.2876, lng: 79.3129, distanceHint: '~580 km', icon: 'temple-hindu', category: 'pilgrimage' },
    { id: 'kumbakonam', name: 'Kumbakonam', state: 'Tamil Nadu', lat: 10.9617, lng: 79.3881, distanceHint: '~290 km', icon: 'temple-hindu', category: 'pilgrimage' },
    { id: 'varanasi', name: 'Varanasi', state: 'Uttar Pradesh', lat: 25.3176, lng: 82.9739, distanceHint: '~1800 km', icon: 'temple-hindu', category: 'pilgrimage' },
    { id: 'rishikesh', name: 'Rishikesh', state: 'Uttarakhand', lat: 30.0869, lng: 78.2676, distanceHint: '~2200 km', icon: 'temple-hindu', category: 'pilgrimage' },
    { id: 'haridwar', name: 'Haridwar', state: 'Uttarakhand', lat: 29.9457, lng: 78.1642, distanceHint: '~2180 km', icon: 'temple-hindu', category: 'pilgrimage' },
    { id: 'shirdi', name: 'Shirdi', state: 'Maharashtra', lat: 19.7667, lng: 74.4772, distanceHint: '~1150 km', icon: 'temple-hindu', category: 'pilgrimage' },

    // Major Metros
    { id: 'bangalore', name: 'Bangalore', state: 'Karnataka', lat: 12.9716, lng: 77.5946, distanceHint: '~350 km', icon: 'city', category: 'metro' },
    { id: 'hyderabad', name: 'Hyderabad', state: 'Telangana', lat: 17.3850, lng: 78.4867, distanceHint: '~630 km', icon: 'city', category: 'metro' },
    { id: 'coimbatore', name: 'Coimbatore', state: 'Tamil Nadu', lat: 11.0168, lng: 76.9558, distanceHint: '~500 km', icon: 'city', category: 'metro' },
    { id: 'trichy', name: 'Trichy', state: 'Tamil Nadu', lat: 10.7905, lng: 78.7047, distanceHint: '~330 km', icon: 'city', category: 'metro' },
    { id: 'salem', name: 'Salem', state: 'Tamil Nadu', lat: 11.6643, lng: 78.1460, distanceHint: '~340 km', icon: 'city', category: 'metro' },
    { id: 'mumbai', name: 'Mumbai', state: 'Maharashtra', lat: 19.0760, lng: 72.8777, distanceHint: '~1330 km', icon: 'city', category: 'metro' },
    { id: 'pune', name: 'Pune', state: 'Maharashtra', lat: 18.5204, lng: 73.8567, distanceHint: '~1170 km', icon: 'city', category: 'metro' },
    { id: 'kochi', name: 'Kochi', state: 'Kerala', lat: 9.9312, lng: 76.2673, distanceHint: '~600 km', icon: 'city', category: 'metro' },
    { id: 'vellore', name: 'Vellore', state: 'Tamil Nadu', lat: 12.9165, lng: 79.1325, distanceHint: '~140 km', icon: 'city', category: 'metro' },

    // Nature & Wildlife
    { id: 'lonavala', name: 'Lonavala', state: 'Maharashtra', lat: 18.7546, lng: 73.4062, distanceHint: '~1130 km', icon: 'nature', category: 'nature' },
    { id: 'mahabaleshwar', name: 'Mahabaleshwar', state: 'Maharashtra', lat: 17.9307, lng: 73.6477, distanceHint: '~1050 km', icon: 'nature', category: 'nature' },
    { id: 'thekkady', name: 'Thekkady', state: 'Kerala', lat: 9.5848, lng: 77.1612, distanceHint: '~530 km', icon: 'nature', category: 'nature' },
    { id: 'bandipur', name: 'Bandipur', state: 'Karnataka', lat: 11.6690, lng: 76.6349, distanceHint: '~290 km', icon: 'nature', category: 'nature' },
    { id: 'kabini', name: 'Kabini', state: 'Karnataka', lat: 11.9167, lng: 76.2500, distanceHint: '~220 km', icon: 'nature', category: 'nature' },
];

const MAP_CATEGORIES = [
    { key: 'all', label: 'All', icon: 'map-marker-multiple' },
    { key: 'hill-station', label: 'Hill Stations', icon: 'pine-tree', color: '#10B981' },
    { key: 'coastal', label: 'Coastal', icon: 'beach', color: '#06B6D4' },
    { key: 'heritage', label: 'Heritage', icon: 'castle', color: '#F59E0B' },
    { key: 'pilgrimage', label: 'Pilgrimage', icon: 'temple-hindu', color: '#EC4899' },
    { key: 'metro', label: 'Cities', icon: 'city', color: '#3B82F6' },
    { key: 'nature', label: 'Nature', icon: 'nature', color: '#84CC16' },
];

const CATEGORY_COLORS: Record<string, string> = {
    'hill-station': '#10B981',
    'coastal': '#06B6D4',
    'heritage': '#F59E0B',
    'pilgrimage': '#EC4899',
    'metro': '#3B82F6',
    'nature': '#84CC16',
};

interface OutstationMapModalProps {
    visible: boolean;
    onClose: () => void;
    onSelectDestination: (name: string, address: string, lat: number, lng: number) => void;
    userLocation?: { latitude: number; longitude: number };
}

export default function OutstationMapModal({
    visible,
    onClose,
    onSelectDestination,
    userLocation,
}: OutstationMapModalProps) {
    const { colors: appColors, isDark } = useAppTheme();
    const mapRef = useRef<MapView>(null);

    // Fetch dynamic backend outstation locations
    const { data: backendResponse } = useGetOutstationLocationsQuery(undefined, {
        skip: !visible,
    });

    // Merge backend data with local fallback
    const allDestinations: OutstationDestinationItem[] = useMemo(() => {
        const backendData = backendResponse?.data;
        if (Array.isArray(backendData) && backendData.length > 0) {
            return backendData;
        }
        return DEFAULT_OUTSTATION_DESTINATIONS;
    }, [backendResponse]);

    const [searchQuery, setSearchQuery] = useState('');
    const [selectedCategory, setSelectedCategory] = useState('all');
    const [selectedDest, setSelectedDest] = useState<OutstationDestinationItem | null>(null);

    // Initial map region (default centered on South India with good overview)
    const initialRegion: Region = useMemo(() => {
        if (userLocation?.latitude && userLocation?.longitude) {
            return {
                latitude: userLocation.latitude,
                longitude: userLocation.longitude,
                latitudeDelta: 4.5,
                longitudeDelta: 4.5,
            };
        }
        return {
            latitude: 13.0822,
            longitude: 80.2755,
            latitudeDelta: 5.0,
            longitudeDelta: 5.0,
        };
    }, [userLocation]);

    // Filter destinations based on category and search query
    const filteredDestinations = useMemo(() => {
        let list = allDestinations;

        if (selectedCategory !== 'all') {
            list = list.filter(d => d.category === selectedCategory);
        }

        if (searchQuery.trim().length > 0) {
            const query = searchQuery.toLowerCase().trim();
            list = list.filter(
                d =>
                    d.name.toLowerCase().includes(query) ||
                    d.state.toLowerCase().includes(query)
            );
        }

        return list;
    }, [allDestinations, selectedCategory, searchQuery]);

    // Focus on a selected destination marker
    const handleSelectMarker = (dest: OutstationDestinationItem) => {
        setSelectedDest(dest);
        mapRef.current?.animateToRegion(
            {
                latitude: dest.lat,
                longitude: dest.lng,
                latitudeDelta: 0.8,
                longitudeDelta: 0.8,
            },
            600
        );
    };

    // Confirm destination and close map
    const handleConfirmDestination = (dest: OutstationDestinationItem) => {
        const address = `${dest.name}, ${dest.state}, India`;
        onSelectDestination(dest.name, address, dest.lat, dest.lng);
        onClose();
    };

    // Recenter to user's location
    const handleRecenter = () => {
        if (userLocation?.latitude && userLocation?.longitude) {
            mapRef.current?.animateToRegion(
                {
                    latitude: userLocation.latitude,
                    longitude: userLocation.longitude,
                    latitudeDelta: 3.0,
                    longitudeDelta: 3.0,
                },
                500
            );
        } else {
            mapRef.current?.animateToRegion(initialRegion, 500);
        }
    };

    return (
        <Modal
            visible={visible}
            animationType="slide"
            transparent={false}
            onRequestClose={onClose}
            statusBarTranslucent
        >
            <View style={[styles.container, { backgroundColor: appColors.background }]}>
                {/* Full Map View */}
                <MapView
                    ref={mapRef}
                    provider={PROVIDER_GOOGLE}
                    style={StyleSheet.absoluteFillObject}
                    customMapStyle={isDark ? darkMapStyle : undefined}
                    initialRegion={initialRegion}
                    showsUserLocation={true}
                    showsMyLocationButton={false}
                    showsCompass={false}
                >
                    {/* Destination Markers */}
                    {filteredDestinations.map(dest => {
                        const isSelected = selectedDest?.id === dest.id;
                        const pinColor = CATEGORY_COLORS[dest.category] || appColors.primary;

                        return (
                            <Marker
                                key={dest.id}
                                coordinate={{ latitude: dest.lat, longitude: dest.lng }}
                                onPress={() => handleSelectMarker(dest)}
                                tracksViewChanges={false}
                            >
                                <View style={styles.markerContainer}>
                                    <View
                                        style={[
                                            styles.markerBubble,
                                            {
                                                backgroundColor: isSelected ? '#1E293B' : pinColor,
                                                borderColor: '#FFFFFF',
                                                transform: [{ scale: isSelected ? 1.25 : 1 }],
                                            },
                                        ]}
                                    >
                                        <MaterialCommunityIcons
                                            name={dest.icon || 'map-marker'}
                                            size={isSelected ? 18 : 14}
                                            color="#FFFFFF"
                                        />
                                    </View>
                                    <View
                                        style={[
                                            styles.markerLabelContainer,
                                            {
                                                backgroundColor: isDark
                                                    ? 'rgba(15, 23, 42, 0.95)'
                                                    : 'rgba(255, 255, 255, 0.95)',
                                                borderColor: isSelected ? pinColor : appColors.border,
                                                borderWidth: isSelected ? 1.5 : 0.8,
                                            },
                                        ]}
                                    >
                                        <Text
                                            allowFontScaling={true}
                                            maxFontSizeMultiplier={1.2}
                                            numberOfLines={1}
                                            style={[
                                                styles.markerLabelText,
                                                {
                                                    color: isDark ? '#FFFFFF' : '#1E293B',
                                                    fontWeight: isSelected ? '800' : '600',
                                                },
                                            ]}
                                        >
                                            {dest.name}
                                        </Text>
                                    </View>
                                </View>
                            </Marker>
                        );
                    })}
                </MapView>

                {/* --- TOP FLOATING CONTROLS --- */}
                <View style={styles.topControls}>
                    {/* Search & Close Row */}
                    <View
                        style={[
                            styles.searchBar,
                            {
                                backgroundColor: isDark ? '#0A1931' : '#FFFFFF',
                                borderColor: appColors.border,
                            },
                        ]}
                    >
                        <MaterialCommunityIcons
                            name="magnify"
                            size={20}
                            color={appColors.secondaryText}
                            style={{ marginRight: 8 }}
                        />
                        <TextInput
                            value={searchQuery}
                            onChangeText={setSearchQuery}
                            placeholder="Search outstation destination or state..."
                            placeholderTextColor={appColors.secondaryText}
                            allowFontScaling={true}
                            maxFontSizeMultiplier={1.2}
                            style={[
                                styles.searchInput,
                                { color: isDark ? '#FFFFFF' : '#1E293B' },
                            ]}
                        />
                        {searchQuery.length > 0 && (
                            <TouchableOpacity
                                onPress={() => setSearchQuery('')}
                                style={{ padding: 4 }}
                            >
                                <MaterialCommunityIcons
                                    name="close-circle"
                                    size={18}
                                    color={appColors.secondaryText}
                                />
                            </TouchableOpacity>
                        )}
                        <TouchableOpacity
                            onPress={onClose}
                            style={[
                                styles.closeButton,
                                { backgroundColor: isDark ? '#1E293B' : '#F1F5F9' },
                            ]}
                        >
                            <MaterialCommunityIcons
                                name="close"
                                size={18}
                                color={appColors.text}
                            />
                        </TouchableOpacity>
                    </View>

                    {/* Category Filter Chips */}
                    <ScrollView
                        horizontal
                        showsHorizontalScrollIndicator={false}
                        contentContainerStyle={styles.categoryContainer}
                    >
                        {MAP_CATEGORIES.map(cat => {
                            const isActive = selectedCategory === cat.key;
                            return (
                                <TouchableOpacity
                                    key={cat.key}
                                    onPress={() => {
                                        setSelectedCategory(cat.key);
                                        setSelectedDest(null);
                                    }}
                                    style={[
                                        styles.categoryChip,
                                        {
                                            backgroundColor: isActive
                                                ? (cat.color || appColors.primary)
                                                : isDark
                                                    ? 'rgba(10, 25, 49, 0.9)'
                                                    : 'rgba(255, 255, 255, 0.95)',
                                            borderColor: isActive
                                                ? (cat.color || appColors.primary)
                                                : appColors.border,
                                        },
                                    ]}
                                >
                                    <MaterialCommunityIcons
                                        name={cat.icon}
                                        size={14}
                                        color={isActive ? '#FFFFFF' : appColors.secondaryText}
                                    />
                                    <Text
                                        allowFontScaling={true}
                                        maxFontSizeMultiplier={1.2}
                                        style={[
                                            styles.categoryText,
                                            {
                                                color: isActive ? '#FFFFFF' : appColors.text,
                                                fontWeight: isActive ? '700' : '500',
                                            },
                                        ]}
                                    >
                                        {cat.label}
                                    </Text>
                                </TouchableOpacity>
                            );
                        })}
                    </ScrollView>

                    {/* Badge showing destination count */}
                    <View
                        style={[
                            styles.countBadge,
                            {
                                backgroundColor: isDark
                                    ? 'rgba(10, 25, 49, 0.85)'
                                    : 'rgba(255, 255, 255, 0.9)',
                                borderColor: appColors.border,
                            },
                        ]}
                    >
                        <MaterialCommunityIcons name="map-marker-check" size={13} color="#10B981" />
                        <Text
                            allowFontScaling={true}
                            maxFontSizeMultiplier={1.2}
                            style={[styles.countBadgeText, { color: appColors.secondaryText }]}
                        >
                            {filteredDestinations.length} Supported Outstation Locations
                        </Text>
                    </View>
                </View>

                {/* --- FLOATING RECENTER BUTTON --- */}
                <TouchableOpacity
                    onPress={handleRecenter}
                    style={[
                        styles.recenterBtn,
                        {
                            backgroundColor: isDark ? '#0A1931' : '#FFFFFF',
                            borderColor: appColors.border,
                        },
                    ]}
                >
                    <MaterialCommunityIcons
                        name="crosshairs-gps"
                        size={22}
                        color={appColors.primary}
                    />
                </TouchableOpacity>

                {/* --- BOTTOM SHEET / SELECTED DESTINATION CARD --- */}
                {selectedDest && (
                    <View
                        style={[
                            styles.bottomCard,
                            {
                                backgroundColor: isDark ? '#0A1931' : '#FFFFFF',
                                borderColor: appColors.border,
                            },
                        ]}
                    >
                        <View style={styles.bottomCardContent}>
                            <View style={{ flex: 1, marginRight: 12 }}>
                                <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 4 }}>
                                    <View
                                        style={[
                                            styles.categoryDot,
                                            {
                                                backgroundColor:
                                                    CATEGORY_COLORS[selectedDest.category] || appColors.primary,
                                            },
                                        ]}
                                    />
                                    <Text
                                        allowFontScaling={true}
                                        maxFontSizeMultiplier={1.2}
                                        style={[
                                            styles.bottomCategoryText,
                                            {
                                                color:
                                                    CATEGORY_COLORS[selectedDest.category] || appColors.primary,
                                            },
                                        ]}
                                    >
                                        {selectedDest.category.toUpperCase().replace('-', ' ')}
                                    </Text>
                                    <Text
                                        allowFontScaling={true}
                                        maxFontSizeMultiplier={1.2}
                                        style={[styles.bottomDistanceText, { color: appColors.secondaryText }]}
                                    >
                                        • {selectedDest.distanceHint}
                                    </Text>
                                </View>

                                <Text
                                    allowFontScaling={true}
                                    maxFontSizeMultiplier={1.2}
                                    style={[styles.bottomTitle, { color: isDark ? '#FFFFFF' : '#1E293B' }]}
                                >
                                    {selectedDest.name}
                                </Text>
                                <Text
                                    allowFontScaling={true}
                                    maxFontSizeMultiplier={1.2}
                                    style={[styles.bottomSubtitle, { color: appColors.secondaryText }]}
                                >
                                    {selectedDest.state}, India
                                </Text>
                            </View>

                            <TouchableOpacity
                                onPress={() => handleConfirmDestination(selectedDest)}
                                style={[
                                    styles.selectDestinationBtn,
                                    { backgroundColor: appColors.primary },
                                ]}
                            >
                                <Text
                                    allowFontScaling={true}
                                    maxFontSizeMultiplier={1.2}
                                    style={styles.selectBtnText}
                                >
                                    Select
                                </Text>
                                <MaterialCommunityIcons
                                    name="arrow-right"
                                    size={16}
                                    color="#FFFFFF"
                                    style={{ marginLeft: 4 }}
                                />
                            </TouchableOpacity>
                        </View>
                    </View>
                )}
            </View>
        </Modal>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    topControls: {
        position: 'absolute',
        top: Platform.OS === 'ios' ? vS(50) : vS(40),
        left: hS(16),
        right: hS(16),
        zIndex: 10,
    },
    searchBar: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: hS(14),
        height: vS(50),
        borderRadius: mS(14),
        borderWidth: 1,
        ...Platform.select({
            ios: { shadowColor: '#000', shadowOffset: { width: 0, height: 3 }, shadowOpacity: 0.15, shadowRadius: 6 },
            android: { elevation: 6 },
        }),
    },
    searchInput: {
        flex: 1,
        fontSize: mS(14),
        fontWeight: '500',
        paddingVertical: 0,
    },
    closeButton: {
        width: mS(32),
        height: mS(32),
        borderRadius: mS(16),
        alignItems: 'center',
        justifyContent: 'center',
        marginLeft: hS(8),
    },
    categoryContainer: {
        gap: hS(8),
        paddingVertical: vS(10),
    },
    categoryChip: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: hS(12),
        paddingVertical: vS(7),
        borderRadius: mS(20),
        borderWidth: 1,
        ...Platform.select({
            ios: { shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.1, shadowRadius: 2 },
            android: { elevation: 2 },
        }),
    },
    categoryText: {
        fontSize: mS(12),
        marginLeft: hS(6),
    },
    countBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        alignSelf: 'flex-start',
        paddingHorizontal: hS(10),
        paddingVertical: vS(4),
        borderRadius: mS(12),
        borderWidth: 1,
        marginTop: vS(2),
    },
    countBadgeText: {
        fontSize: mS(11),
        fontWeight: '600',
        marginLeft: hS(5),
    },
    recenterBtn: {
        position: 'absolute',
        right: hS(16),
        bottom: vS(140),
        width: mS(46),
        height: mS(46),
        borderRadius: mS(23),
        alignItems: 'center',
        justifyContent: 'center',
        borderWidth: 1,
        ...Platform.select({
            ios: { shadowColor: '#000', shadowOffset: { width: 0, height: 3 }, shadowOpacity: 0.2, shadowRadius: 5 },
            android: { elevation: 5 },
        }),
    },
    bottomCard: {
        position: 'absolute',
        bottom: vS(24),
        left: hS(16),
        right: hS(16),
        borderRadius: mS(18),
        padding: mS(16),
        borderWidth: 1,
        ...Platform.select({
            ios: { shadowColor: '#000', shadowOffset: { width: 0, height: 6 }, shadowOpacity: 0.25, shadowRadius: 10 },
            android: { elevation: 10 },
        }),
    },
    bottomCardContent: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
    },
    categoryDot: {
        width: mS(7),
        height: mS(7),
        borderRadius: mS(4),
        marginRight: hS(6),
    },
    bottomCategoryText: {
        fontSize: mS(11),
        fontWeight: '700',
        letterSpacing: 0.5,
    },
    bottomDistanceText: {
        fontSize: mS(11),
        fontWeight: '500',
        marginLeft: hS(6),
    },
    bottomTitle: {
        fontSize: mS(18),
        fontWeight: '800',
        marginTop: vS(2),
    },
    bottomSubtitle: {
        fontSize: mS(13),
        fontWeight: '500',
        marginTop: vS(1),
    },
    selectDestinationBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: hS(18),
        paddingVertical: vS(12),
        borderRadius: mS(12),
    },
    selectBtnText: {
        color: '#FFFFFF',
        fontSize: mS(14),
        fontWeight: '700',
    },
    markerContainer: {
        alignItems: 'center',
    },
    markerBubble: {
        width: mS(28),
        height: mS(28),
        borderRadius: mS(14),
        alignItems: 'center',
        justifyContent: 'center',
        borderWidth: 1.5,
        ...Platform.select({
            ios: { shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.25, shadowRadius: 3 },
            android: { elevation: 4 },
        }),
    },
    markerLabelContainer: {
        marginTop: vS(3),
        paddingHorizontal: hS(6),
        paddingVertical: vS(2),
        borderRadius: mS(6),
        maxWidth: hS(100),
    },
    markerLabelText: {
        fontSize: mS(10),
    },
});
