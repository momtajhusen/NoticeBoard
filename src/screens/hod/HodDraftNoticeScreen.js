import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, TextInput, Modal, Alert, ActivityIndicator, Platform } from 'react-native';
import { useTheme } from '../../themes/ThemeContext';
import { rw, rh, rf } from '../../constants/responsive';
import { Ionicons } from '@expo/vector-icons';
import { createHodNotice, getCategories } from '../../services';
import * as DocumentPicker from 'expo-document-picker';
import * as ImagePicker from 'expo-image-picker';
import DateTimePicker from '@react-native-community/datetimepicker';

const HodDraftNoticeScreen = ({ navigation }) => {
    const { theme } = useTheme();
    const [noticeTitle, setNoticeTitle] = useState('');
    const [noticeContent, setNoticeContent] = useState('');
    const [selectedCategory, setSelectedCategory] = useState('');
    const [customCategory, setCustomCategory] = useState('');
    const [selectedCriticality, setSelectedCriticality] = useState('');
    const [selectedSemester, setSelectedSemester] = useState([]);
    const [selectedSection, setSelectedSection] = useState([]);
    const [expiryDate, setExpiryDate] = useState('');
    const [selectedLanguage, setSelectedLanguage] = useState('english');
    const [attachmentType, setAttachmentType] = useState('');
    const [attachment, setAttachment] = useState(null);
    const [showCategoryModal, setShowCategoryModal] = useState(false);
    const [showCriticalityModal, setShowCriticalityModal] = useState(false);
    const [showSemesterModal, setShowSemesterModal] = useState(false);
    const [showSectionModal, setShowSectionModal] = useState(false);
    const [showLanguageModal, setShowLanguageModal] = useState(false);
    const [showAttachmentModal, setShowAttachmentModal] = useState(false);
    const [showDatePicker, setShowDatePicker] = useState(false);
    const [selectedDate, setSelectedDate] = useState(new Date());
    const [loading, setLoading] = useState(false);
    const [categoriesLoading, setCategoriesLoading] = useState(true);
    const [categories, setCategories] = useState([]);
    const [categoryMap, setCategoryMap] = useState({});

    const getDefaultExpiryDate = () => {
        const date = new Date();
        date.setDate(date.getDate() + 10);
        const day = String(date.getDate()).padStart(2, '0');
        const month = String(date.getMonth() + 1).padStart(2, '0');
        const year = date.getFullYear();
        return `${day}-${month}-${year}`;
    };

    useEffect(() => {
        fetchCategories();
        // Set default expiry date
        setExpiryDate(getDefaultExpiryDate());
    }, []);

    const fetchCategories = async () => {
        try {
            setCategoriesLoading(true);
            const response = await getCategories();
            
            if (response.data.success) {
                const categoryNames = response.data.data.map(cat => cat.name);
                const idMap = {};
                response.data.data.forEach(cat => {
                    idMap[cat.name] = cat.id;
                });
                
                setCategories([...categoryNames, 'Custom']);
                setCategoryMap(idMap);
            }
        } catch (error) {
            setCategories(['Academic', 'Cultural', 'Exam', 'Emergency', 'Sports', 'Custom']);
            Alert.alert('Warning', 'Failed to load categories from server. Using default categories.', [{ text: 'OK' }]);
        } finally {
            setCategoriesLoading(false);
        }
    };

    const getDaysUntilExpiry = () => {
        if (!expiryDate) return null;
        
        const [day, month, year] = expiryDate.split('-').map(Number);
        const expiryDateObj = new Date(year, month - 1, day);
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        expiryDateObj.setHours(0, 0, 0, 0);
        
        const diffTime = expiryDateObj - today;
        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
        
        return diffDays;
    };

    const handleDateChange = (event, date) => {
        if (Platform.OS === 'android') {
            setShowDatePicker(false);
        }

        if (date) {
            setSelectedDate(date);
            const day = String(date.getDate()).padStart(2, '0');
            const month = String(date.getMonth() + 1).padStart(2, '0');
            const year = date.getFullYear();
            const formattedDate = `${day}-${month}-${year}`;
            
            setExpiryDate(formattedDate);
        }
    };

    const handleDatePickerOpen = () => {
        if (expiryDate) {
            const [day, month, year] = expiryDate.split('-').map(Number);
            setSelectedDate(new Date(year, month - 1, day));
        } else {
            const tomorrow = new Date();
            tomorrow.setDate(tomorrow.getDate() + 1);
            setSelectedDate(tomorrow);
        }
        setShowDatePicker(true);
    };

    const criticalities = [
        { 
            key: 'high', 
            label: 'High', 
            color: '#FF4444', 
            icon: 'warning',
            description: 'Published directly without approval'
        },
        { 
            key: 'moderate', 
            label: 'Moderate', 
            color: '#FFB800', 
            icon: 'alert-circle',
            description: 'Published directly without approval'
        },
        { 
            key: 'low', 
            label: 'Low', 
            color: '#00C853', 
            icon: 'checkmark-circle',
            description: 'Published directly without approval'
        }
    ];

    const semesters = ['1', '2', '3', '4', '5', '6', '7', '8'];
    const sections = ['A', 'B', 'C', 'D'];
    const languages = [
        { label: 'English', value: 'english' },
        { label: 'Kannada', value: 'kannada' },
        { label: 'Hindi', value: 'hindi' }
    ];

    const attachmentTypes = [
        { icon: 'image-outline', label: 'Image', value: 'image', mimeTypes: ['image/*'] },
        { icon: 'videocam-outline', label: 'Video', value: 'video', mimeTypes: ['video/*'] },
        { icon: 'volume-high-outline', label: 'Audio', value: 'audio', mimeTypes: ['audio/*'] },
        { icon: 'document-text-outline', label: 'PDF', value: 'pdf', mimeTypes: ['application/pdf'] },
        { icon: 'document-outline', label: 'Text', value: 'text', mimeTypes: ['text/*'] },
        { icon: 'grid-outline', label: 'CSV', value: 'csv', mimeTypes: ['text/csv'] },
    ];

    const getCriticalityColor = (criticality) => {
        const item = criticalities.find(c => c.key === criticality);
        return item ? item.color : theme.subtext;
    };

    const handleSemesterToggle = (sem) => {
        if (selectedSemester.includes(sem)) {
            setSelectedSemester(selectedSemester.filter(s => s !== sem));
        } else {
            setSelectedSemester([...selectedSemester, sem]);
        }
    };

    const handleSectionToggle = (sec) => {
        if (selectedSection.includes(sec)) {
            setSelectedSection(selectedSection.filter(s => s !== sec));
        } else {
            setSelectedSection([...selectedSection, sec]);
        }
    };

    const validateForm = () => {
        if (!noticeTitle.trim()) {
            Alert.alert('Error', 'Notice title is required');
            return false;
        }
        if (!noticeContent.trim()) {
            Alert.alert('Error', 'Notice content is required');
            return false;
        }
        if (!selectedCategory) {
            Alert.alert('Error', 'Please select a category');
            return false;
        }
        if (selectedCategory === 'Custom' && !customCategory.trim()) {
            Alert.alert('Error', 'Custom category name is required');
            return false;
        }
        if (!selectedCriticality) {
            Alert.alert('Error', 'Please select criticality level');
            return false;
        }
        if (selectedSemester.length === 0) {
            Alert.alert('Error', 'Please select at least one semester');
            return false;
        }
        if (selectedSection.length === 0) {
            Alert.alert('Error', 'Please select at least one section');
            return false;
        }
        if (!expiryDate) {
            Alert.alert('Error', 'Expiry date is required');
            return false;
        }

        const dateRegex = /^\d{2}-\d{2}-\d{4}$/;
        if (!dateRegex.test(expiryDate)) {
            Alert.alert('Error', 'Date must be in DD-MM-YYYY format');
            return false;
        }

        const [day, month, year] = expiryDate.split('-').map(Number);
        const expiryDateObj = new Date(year, month - 1, day);
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        
        if (expiryDateObj < today) {
            Alert.alert('Error', 'Expiry date must be in the future');
            return false;
        }

        return true;
    };

    const handlePublish = async () => {
        if (!validateForm()) return;

        Alert.alert(
            'Publish Notice',
            'This notice will be published directly to students. Continue?',
            [
                { text: 'Cancel', style: 'cancel' },
                {
                    text: 'Publish',
                    onPress: async () => {
                        try {
                            setLoading(true);

                            const formData = new FormData();
                            formData.append('title', noticeTitle.trim());
                            formData.append('content', noticeContent.trim());
                            
                            if (selectedCategory === 'Custom') {
                                formData.append('category_name', customCategory.trim());
                            } else if (categoryMap[selectedCategory]) {
                                formData.append('category_id', categoryMap[selectedCategory]);
                            } else {
                                formData.append('category_name', selectedCategory);
                            }
                            
                            const criticalityMap = {
                                'high': 'high',
                                'moderate': 'medium',
                                'low': 'low'
                            };
                            formData.append('criticality', criticalityMap[selectedCriticality] || selectedCriticality);
                            
                            const [day, month, year] = expiryDate.split('-');
                            formData.append('expiry_date', `${year}-${month}-${day}`);
                            formData.append('language', selectedLanguage);

                            const noticeType = attachment ? attachmentType : 'text';
                            formData.append('notice_type', noticeType);
                            
                            selectedSemester.forEach(sem => {
                                formData.append('target_semesters[]', sem);
                            });
                            selectedSection.forEach(sec => {
                                formData.append('target_sections[]', sec);
                            });

                            if (attachment) {
                                const file = {
                                    uri: attachment.uri,
                                    type: attachment.mimeType || attachment.type || 'application/octet-stream',
                                    name: attachment.name || `attachment.${attachmentType}`,
                                };
                                formData.append('file', file);
                            }

                            const response = await createHodNotice(formData);

                            if (response.data.success) {
                                Alert.alert(
                                    'Success',
                                    'Notice published successfully!',
                                    [{ 
                                        text: 'OK', 
                                        onPress: () => {
                                            resetForm();
                                            navigation.goBack();
                                        }
                                    }]
                                );
                            } else {
                                Alert.alert('Error', response.data.message || 'Failed to publish notice');
                            }
                        } catch (error) {
                            const errorMessage = error.response?.data?.message 
                                || error.response?.data?.error 
                                || error.message
                                || 'Failed to publish notice. Please try again.';
                            
                            Alert.alert('Error', errorMessage);
                        } finally {
                            setLoading(false);
                        }
                    }
                }
            ]
        );
    };

    const handleSaveDraft = () => {
        Alert.alert('Info', 'Draft functionality will be implemented soon');
    };

    const resetForm = () => {
        setNoticeTitle('');
        setNoticeContent('');
        setSelectedCategory('');
        setCustomCategory('');
        setSelectedCriticality('');
        setSelectedSemester([]);
        setSelectedSection([]);
        setExpiryDate('');
        setAttachment(null);
        setAttachmentType('');
    };

    if (categoriesLoading) {
        return (
            <View style={[styles.container, styles.centerContent, { backgroundColor: theme.background }]}>
                <ActivityIndicator size="large" color={theme.accent} />
                <Text style={[styles.loadingText, { color: theme.subtext }]}>Loading...</Text>
            </View>
        );
    }

    return (
        <View style={[styles.container, { backgroundColor: theme.background }]}>
            <View style={[styles.header, { backgroundColor: theme.secondary, borderBottomColor: theme.border }]}>
                <Text style={[styles.headerTitle, { color: theme.text }]}>Draft Notice</Text>
                <TouchableOpacity onPress={handleSaveDraft}>
                    <Ionicons name="save-outline" size={rf(2.5)} color={theme.accent} />
                </TouchableOpacity>
            </View>

            <ScrollView 
                style={styles.scrollView}
                showsVerticalScrollIndicator={false}
                contentContainerStyle={styles.scrollContent}
            >
                <View style={[styles.infoCard, { backgroundColor: theme.accent + '15', borderColor: theme.accent }]}>
                    <Ionicons name="information-circle" size={rf(2.5)} color={theme.accent} />
                    <View style={styles.infoTextContainer}>
                        <Text style={[styles.infoTitle, { color: theme.accent }]}>HOD Direct Publish</Text>
                        <Text style={[styles.infoSubtitle, { color: theme.text }]}>
                            Your notices will be published directly to students without requiring approval.
                        </Text>
                    </View>
                </View>

                <View style={styles.inputSection}>
                    <Text style={[styles.label, { color: theme.text }]}>Notice Title *</Text>
                    <TextInput
                        style={[styles.input, { backgroundColor: theme.secondary, borderColor: theme.border, color: theme.text }]}
                        placeholder="Enter notice title..."
                        placeholderTextColor={theme.subtext}
                        value={noticeTitle}
                        onChangeText={setNoticeTitle}
                        editable={!loading}
                    />
                </View>

                <View style={styles.inputSection}>
                    <Text style={[styles.label, { color: theme.text }]}>Notice Content *</Text>
                    <TextInput
                        style={[styles.textArea, { backgroundColor: theme.secondary, borderColor: theme.border, color: theme.text }]}
                        placeholder="Enter detailed notice content..."
                        placeholderTextColor={theme.subtext}
                        multiline
                        numberOfLines={6}
                        value={noticeContent}
                        onChangeText={setNoticeContent}
                        editable={!loading}
                    />
                </View>

                <View style={styles.inputSection}>
                    <Text style={[styles.label, { color: theme.text }]}>Category *</Text>
                    <TouchableOpacity 
                        style={[styles.selector, { backgroundColor: theme.secondary, borderColor: theme.border }]}
                        onPress={() => !loading && setShowCategoryModal(true)}
                        disabled={loading}
                    >
                        <Text style={[styles.selectorText, { color: selectedCategory ? theme.text : theme.subtext }]}>
                            {selectedCategory || 'Select category'}
                        </Text>
                        <Ionicons name="chevron-down" size={rf(2)} color={theme.subtext} />
                    </TouchableOpacity>
                </View>

                {selectedCategory === 'Custom' && (
                    <View style={styles.inputSection}>
                        <Text style={[styles.label, { color: theme.text }]}>Custom Category Name *</Text>
                        <TextInput
                            style={[styles.input, { backgroundColor: theme.secondary, borderColor: theme.border, color: theme.text }]}
                            placeholder="Enter custom category..."
                            placeholderTextColor={theme.subtext}
                            value={customCategory}
                            onChangeText={setCustomCategory}
                            editable={!loading}
                        />
                    </View>
                )}

                <View style={styles.inputSection}>
                    <Text style={[styles.label, { color: theme.text }]}>Criticality *</Text>
                    <TouchableOpacity 
                        style={[styles.selector, { backgroundColor: theme.secondary, borderColor: theme.border }]}
                        onPress={() => !loading && setShowCriticalityModal(true)}
                        disabled={loading}
                    >
                        {selectedCriticality ? (
                            <View style={styles.criticalityDisplay}>
                                <View style={[styles.criticalityDot, { backgroundColor: getCriticalityColor(selectedCriticality) }]} />
                                <Text style={[styles.selectorText, { color: theme.text }]}>
                                    {criticalities.find(c => c.key === selectedCriticality)?.label}
                                </Text>
                            </View>
                        ) : (
                            <Text style={[styles.selectorText, { color: theme.subtext }]}>
                                Select criticality level
                            </Text>
                        )}
                        <Ionicons name="chevron-down" size={rf(2)} color={theme.subtext} />
                    </TouchableOpacity>
                </View>

                <View style={styles.inputSection}>
                    <Text style={[styles.label, { color: theme.text }]}>Target Semester *</Text>
                    <TouchableOpacity 
                        style={[styles.selector, { backgroundColor: theme.secondary, borderColor: theme.border }]}
                        onPress={() => !loading && setShowSemesterModal(true)}
                        disabled={loading}
                    >
                        <Text style={[styles.selectorText, { color: selectedSemester.length > 0 ? theme.text : theme.subtext }]}>
                            {selectedSemester.length > 0 ? `Semester ${selectedSemester.join(', ')}` : 'Select semester(s)'}
                        </Text>
                        <Ionicons name="chevron-down" size={rf(2)} color={theme.subtext} />
                    </TouchableOpacity>
                </View>

                <View style={styles.inputSection}>
                    <Text style={[styles.label, { color: theme.text }]}>Target Section *</Text>
                    <TouchableOpacity 
                        style={[styles.selector, { backgroundColor: theme.secondary, borderColor: theme.border }]}
                        onPress={() => !loading && setShowSectionModal(true)}
                        disabled={loading}
                    >
                        <Text style={[styles.selectorText, { color: selectedSection.length > 0 ? theme.text : theme.subtext }]}>
                            {selectedSection.length > 0 ? `Section ${selectedSection.join(', ')}` : 'Select section(s)'}
                        </Text>
                        <Ionicons name="chevron-down" size={rf(2)} color={theme.subtext} />
                    </TouchableOpacity>
                </View>

                <View style={styles.inputSection}>
                    <View style={styles.labelRow}>
                        <Text style={[styles.label, { color: theme.text }]}>Expiry Date *</Text>
                        {expiryDate && getDaysUntilExpiry() !== null && (
                            <Text style={[styles.expiryHelper, { color: theme.accent }]}>
                                {getDaysUntilExpiry() === 0 
                                    ? 'Expires today' 
                                    : getDaysUntilExpiry() === 1 
                                    ? 'Expires in 1 day' 
                                    : `Expires in ${getDaysUntilExpiry()} days`}
                            </Text>
                        )}
                    </View>
                    <TouchableOpacity
                        style={[styles.dateSelector, { backgroundColor: theme.secondary, borderColor: theme.border }]}
                        onPress={() => !loading && handleDatePickerOpen()}
                        disabled={loading}
                    >
                        <Ionicons name="calendar-outline" size={rf(2)} color={theme.accent} />
                        <Text style={[styles.dateSelectorText, { color: expiryDate ? theme.text : theme.subtext }]}>
                            {expiryDate || 'Select Expiry Date'}
                        </Text>
                    </TouchableOpacity>
                </View>

                {/* <View style={styles.inputSection}>
                    <Text style={[styles.label, { color: theme.text }]}>Language</Text>
                    <TouchableOpacity 
                        style={[styles.selector, { backgroundColor: theme.secondary, borderColor: theme.border }]}
                        onPress={() => !loading && setShowLanguageModal(true)}
                        disabled={loading}
                    >
                        <Text style={[styles.selectorText, { color: theme.text }]}>
                            {languages.find(l => l.value === selectedLanguage)?.label}
                        </Text>
                        <Ionicons name="chevron-down" size={rf(2)} color={theme.subtext} />
                    </TouchableOpacity>
                </View> */}

                <View style={styles.inputSection}>
                    <Text style={[styles.label, { color: theme.text }]}>Attachment (Optional)</Text>
                    <TouchableOpacity
                        style={[styles.addAttachmentButton, { backgroundColor: theme.secondary, borderColor: theme.border }]}
                        onPress={() => !loading && setShowAttachmentModal(true)}
                        disabled={loading}
                    >
                        <Ionicons name="add-circle-outline" size={rf(2)} color={theme.accent} />
                        <Text style={[styles.addAttachmentText, { color: theme.text }]}>
                            {attachment 
                                ? `${attachmentTypes.find(t => t.value === attachmentType)?.label} attached`
                                : 'Add Attachment'}
                        </Text>
                        <Ionicons name="chevron-forward" size={rf(1.8)} color={theme.subtext} />
                    </TouchableOpacity>

                    {attachment && (
                        <View style={[styles.attachmentPreview, { backgroundColor: theme.accent + '10', borderColor: theme.accent }]}>
                            <View style={styles.attachmentPreviewContent}>
                                <View style={[styles.attachmentPreviewIcon, { backgroundColor: theme.accent + '20' }]}>
                                    <Ionicons 
                                        name={attachmentTypes.find(t => t.value === attachmentType)?.icon || 'document-outline'} 
                                        size={rf(2)} 
                                        color={theme.accent} 
                                    />
                                </View>
                                <View style={styles.attachmentPreviewText}>
                                    <Text style={[styles.attachmentFileName, { color: theme.text }]} numberOfLines={1}>
                                        {attachment.name || 'Attached File'}
                                    </Text>
                                    <Text style={[styles.attachmentFileType, { color: theme.subtext }]}>
                                        {attachmentTypes.find(t => t.value === attachmentType)?.label}
                                        {attachment.size && ` • ${(attachment.size / 1024).toFixed(1)} KB`}
                                    </Text>
                                </View>
                            </View>
                            <TouchableOpacity
                                style={styles.removeAttachmentButton}
                                onPress={() => {
                                    setAttachment(null);
                                    setAttachmentType('');
                                }}
                            >
                                <Ionicons name="close-circle" size={rf(2.2)} color="#FF4444" />
                            </TouchableOpacity>
                        </View>
                    )}
                </View>

                <View style={styles.actionSection}>
                    {/* <TouchableOpacity 
                        style={[styles.draftButton, { backgroundColor: theme.secondary, borderColor: theme.accent }]}
                        onPress={handleSaveDraft}
                        disabled={loading}
                    >
                        <Ionicons name="save-outline" size={rf(2)} color={theme.accent} />
                        <Text style={[styles.draftButtonText, { color: theme.accent }]}>
                            Save as Draft
                        </Text>
                    </TouchableOpacity> */}

                    <TouchableOpacity 
                        style={[styles.publishButton, { backgroundColor: loading ? theme.border : theme.accent }]}
                        onPress={handlePublish}
                        disabled={loading}
                    >
                        {loading ? (
                            <ActivityIndicator color="#FFFFFF" />
                        ) : (
                            <>
                                <Ionicons name="send" size={rf(2)} color="#FFFFFF" />
                                <Text style={styles.publishButtonText}>Publish Notice</Text>
                            </>
                        )}
                    </TouchableOpacity>
                </View>
            </ScrollView>

            {/* Date Picker */}
            {showDatePicker && (
                Platform.OS === 'ios' ? (
                    <Modal
                        visible={showDatePicker}
                        transparent
                        animationType="slide"
                        onRequestClose={() => setShowDatePicker(false)}
                    >
                        <View style={styles.modalOverlay}>
                            <TouchableOpacity
                                style={styles.modalBackdrop}
                                activeOpacity={1}
                                onPress={() => setShowDatePicker(false)}
                            />
                            <View style={[styles.datePickerModal, { backgroundColor: theme.secondary }]}>
                                <View style={styles.datePickerHeader}>
                                    <TouchableOpacity onPress={() => setShowDatePicker(false)}>
                                        <Text style={[styles.datePickerButton, { color: theme.accent }]}>Done</Text>
                                    </TouchableOpacity>
                                </View>
                                <DateTimePicker
                                    value={selectedDate}
                                    mode="date"
                                    display="spinner"
                                    onChange={handleDateChange}
                                    minimumDate={new Date()}
                                    textColor={theme.text}
                                />
                            </View>
                        </View>
                    </Modal>
                ) : (
                    <DateTimePicker
                        value={selectedDate}
                        mode="date"
                        display="default"
                        onChange={handleDateChange}
                        minimumDate={new Date()}
                    />
                )
            )}

            {/* Attachment Type Modal */}
            <Modal visible={showAttachmentModal} transparent animationType="fade" onRequestClose={() => setShowAttachmentModal(false)}>
                <View style={styles.modalOverlay}>
                    <TouchableOpacity style={styles.modalBackdrop} activeOpacity={1} onPress={() => setShowAttachmentModal(false)} />
                    <View style={[styles.modalContent, { backgroundColor: theme.secondary }]}>
                        <Text style={[styles.modalTitle, { color: theme.text }]}>Select Attachment Type</Text>
                        <ScrollView showsVerticalScrollIndicator={false}>
                            {attachmentTypes.map((type) => (
                                <TouchableOpacity
                                    key={type.value}
                                    style={[
                                        styles.attachmentModalOption,
                                        { borderBottomColor: theme.border },
                                        attachmentType === type.value && { backgroundColor: theme.accent + '10' }
                                    ]}
                                    onPress={async () => {
                                        setAttachmentType(type.value);
                                        setShowAttachmentModal(false);
                                        
                                        setTimeout(async () => {
                                            try {
                                                if (type.value === 'image') {
                                                    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
                                                    if (status !== 'granted') {
                                                        Alert.alert('Permission Required', 'Please grant permission to access photos');
                                                        return;
                                                    }

                                                    const result = await ImagePicker.launchImageLibraryAsync({
                                                        mediaTypes: ['images'],
                                                        allowsEditing: true,
                                                        quality: 0.8,
                                                    });

                                                    if (!result.canceled) {
                                                        setAttachment(result.assets[0]);
                                                        Alert.alert('Success', 'Image attached successfully');
                                                    }
                                                } else {
                                                    const result = await DocumentPicker.getDocumentAsync({
                                                        type: type.mimeTypes || '*/*',
                                                    });

                                                    if (result.type === 'success') {
                                                        setAttachment(result);
                                                        Alert.alert('Success', 'File attached successfully');
                                                    }
                                                }
                                            } catch (error) {
                                                Alert.alert('Error', 'Failed to attach file');
                                            }
                                        }, 300);
                                    }}
                                >
                                    <View style={styles.attachmentModalOptionContent}>
                                        <View style={[styles.attachmentIconContainer, { backgroundColor: theme.accent + '15' }]}>
                                            <Ionicons name={type.icon} size={rf(2)} color={theme.accent} />
                                        </View>
                                        <Text style={[styles.attachmentModalText, { color: theme.text }]}>
                                            {type.label}
                                        </Text>
                                    </View>
                                    {attachmentType === type.value && (
                                        <Ionicons name="checkmark" size={rf(2)} color={theme.accent} />
                                    )}
                                </TouchableOpacity>
                            ))}
                        </ScrollView>
                    </View>
                </View>
            </Modal>

            {/* Category Modal */}
            <Modal visible={showCategoryModal} transparent animationType="fade" onRequestClose={() => setShowCategoryModal(false)}>
                <View style={styles.modalOverlay}>
                    <TouchableOpacity style={styles.modalBackdrop} activeOpacity={1} onPress={() => setShowCategoryModal(false)} />
                    <View style={[styles.modalContent, { backgroundColor: theme.secondary }]}>
                        <Text style={[styles.modalTitle, { color: theme.text }]}>Select Category</Text>
                        <ScrollView>
                            {categories.map((category) => (
                                <TouchableOpacity
                                    key={category}
                                    style={[styles.modalOption, { borderBottomColor: theme.border }]}
                                    onPress={() => {
                                        setSelectedCategory(category);
                                        setShowCategoryModal(false);
                                    }}
                                >
                                    <Text style={[styles.modalOptionText, { color: selectedCategory === category ? theme.accent : theme.text }]}>
                                        {category}
                                    </Text>
                                    {selectedCategory === category && (
                                        <Ionicons name="checkmark" size={rf(2)} color={theme.accent} />
                                    )}
                                </TouchableOpacity>
                            ))}
                        </ScrollView>
                        <TouchableOpacity
                            style={[styles.modalCloseButton, { backgroundColor: theme.accent }]}
                            onPress={() => setShowCategoryModal(false)}
                        >
                            <Text style={styles.modalCloseText}>Close</Text>
                        </TouchableOpacity>
                    </View>
                </View>
            </Modal>

            {/* Criticality Modal */}
            <Modal visible={showCriticalityModal} transparent animationType="fade" onRequestClose={() => setShowCriticalityModal(false)}>
                <View style={styles.modalOverlay}>
                    <TouchableOpacity style={styles.modalBackdrop} activeOpacity={1} onPress={() => setShowCriticalityModal(false)} />
                    <View style={[styles.modalContent, { backgroundColor: theme.secondary }]}>
                        <Text style={[styles.modalTitle, { color: theme.text }]}>Select Criticality</Text>
                        <ScrollView>
                            {criticalities.map((crit) => (
                                <TouchableOpacity
                                    key={crit.key}
                                    style={[
                                        styles.criticalityModalOption,
                                        { borderBottomColor: theme.border },
                                        selectedCriticality === crit.key && { backgroundColor: theme.accent + '10' }
                                    ]}
                                    onPress={() => {
                                        setSelectedCriticality(crit.key);
                                        setShowCriticalityModal(false);
                                    }}
                                >
                                    <View style={styles.criticalityOptionContent}>
                                        <View style={[styles.criticalityDot, { backgroundColor: crit.color }]} />
                                        <View style={styles.criticalityTextContainer}>
                                            <Text style={[styles.modalOptionText, { color: theme.text }]}>
                                                {crit.label}
                                            </Text>
                                        </View>
                                    </View>
                                    {selectedCriticality === crit.key && (
                                        <Ionicons name="checkmark" size={rf(2)} color={theme.accent} />
                                    )}
                                </TouchableOpacity>
                            ))}
                        </ScrollView>
                        <TouchableOpacity
                            style={[styles.modalCloseButton, { backgroundColor: theme.accent }]}
                            onPress={() => setShowCriticalityModal(false)}
                        >
                            <Text style={styles.modalCloseText}>Close</Text>
                        </TouchableOpacity>
                    </View>
                </View>
            </Modal>

            {/* Semester Modal */}
            <Modal visible={showSemesterModal} transparent animationType="fade" onRequestClose={() => setShowSemesterModal(false)}>
                <View style={styles.modalOverlay}>
                    <TouchableOpacity style={styles.modalBackdrop} activeOpacity={1} onPress={() => setShowSemesterModal(false)} />
                    <View style={[styles.modalContent, { backgroundColor: theme.secondary }]}>
                        <Text style={[styles.modalTitle, { color: theme.text }]}>Select Semester(s)</Text>
                        <ScrollView>
                            {semesters.map((sem) => (
                                <TouchableOpacity
                                    key={sem}
                                    style={[styles.modalOption, { borderBottomColor: theme.border }]}
                                    onPress={() => handleSemesterToggle(sem)}
                                >
                                    <Text style={[styles.modalOptionText, { color: theme.text }]}>
                                        Semester {sem}
                                    </Text>
                                    {selectedSemester.includes(sem) && (
                                        <Ionicons name="checkmark-circle" size={rf(2.2)} color={theme.accent} />
                                    )}
                                </TouchableOpacity>
                            ))}
                        </ScrollView>
                        <TouchableOpacity
                            style={[styles.modalCloseButton, { backgroundColor: theme.accent }]}
                            onPress={() => setShowSemesterModal(false)}
                        >
                            <Text style={styles.modalCloseText}>Done</Text>
                        </TouchableOpacity>
                    </View>
                </View>
            </Modal>

            {/* Section Modal */}
            <Modal visible={showSectionModal} transparent animationType="fade" onRequestClose={() => setShowSectionModal(false)}>
                <View style={styles.modalOverlay}>
                    <TouchableOpacity style={styles.modalBackdrop} activeOpacity={1} onPress={() => setShowSectionModal(false)} />
                    <View style={[styles.modalContent, { backgroundColor: theme.secondary }]}>
                        <Text style={[styles.modalTitle, { color: theme.text }]}>Select Section(s)</Text>
                        <ScrollView>
                            {sections.map((sec) => (
                                <TouchableOpacity
                                    key={sec}
                                    style={[styles.modalOption, { borderBottomColor: theme.border }]}
                                    onPress={() => handleSectionToggle(sec)}
                                >
                                    <Text style={[styles.modalOptionText, { color: theme.text }]}>
                                        Section {sec}
                                    </Text>
                                    {selectedSection.includes(sec) && (
                                        <Ionicons name="checkmark-circle" size={rf(2.2)} color={theme.accent} />
                                    )}
                                </TouchableOpacity>
                            ))}
                        </ScrollView>
                        <TouchableOpacity
                            style={[styles.modalCloseButton, { backgroundColor: theme.accent }]}
                            onPress={() => setShowSectionModal(false)}
                        >
                            <Text style={styles.modalCloseText}>Done</Text>
                        </TouchableOpacity>
                    </View>
                </View>
            </Modal>

            {/* Language Modal */}
            <Modal visible={showLanguageModal} transparent animationType="fade" onRequestClose={() => setShowLanguageModal(false)}>
                <View style={styles.modalOverlay}>
                    <TouchableOpacity style={styles.modalBackdrop} activeOpacity={1} onPress={() => setShowLanguageModal(false)} />
                    <View style={[styles.modalContent, { backgroundColor: theme.secondary }]}>
                        <Text style={[styles.modalTitle, { color: theme.text }]}>Select Language</Text>
                        <ScrollView>
                            {languages.map((lang) => (
                                <TouchableOpacity
                                    key={lang.value}
                                    style={[styles.modalOption, { borderBottomColor: theme.border }]}
                                    onPress={() => {
                                        setSelectedLanguage(lang.value);
                                        setShowLanguageModal(false);
                                    }}
                                >
                                    <Text style={[styles.modalOptionText, { color: selectedLanguage === lang.value ? theme.accent : theme.text }]}>
                                        {lang.label}
                                    </Text>
                                    {selectedLanguage === lang.value && (
                                        <Ionicons name="checkmark" size={rf(2)} color={theme.accent} />
                                    )}
                                </TouchableOpacity>
                            ))}
                        </ScrollView>
                        <TouchableOpacity
                            style={[styles.modalCloseButton, { backgroundColor: theme.accent }]}
                            onPress={() => setShowLanguageModal(false)}
                        >
                            <Text style={styles.modalCloseText}>Close</Text>
                        </TouchableOpacity>
                    </View>
                </View>
            </Modal>
        </View>
    );
};

const styles = StyleSheet.create({
    container: { flex: 1 },
    centerContent: {
        justifyContent: 'center',
        alignItems: 'center',
        gap: rh(2),
    },
    loadingText: {
        fontSize: rf(1.6),
        fontWeight: '500',
    },
    header: {
        paddingTop: rh(6),
        paddingHorizontal: rw(4),
        paddingBottom: rh(2),
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        borderBottomWidth: 1,
    },
    headerTitle: { fontSize: rf(2.4), fontWeight: '700' },
    scrollView: { flex: 1 },
    scrollContent: { paddingBottom: rh(3) },
    infoCard: {
        marginHorizontal: rw(4),
        marginTop: rh(2),
        padding: rw(4),
        borderRadius: rw(3),
        borderWidth: 1.5,
        flexDirection: 'row',
        alignItems: 'center',
        gap: rw(3),
    },
    infoTextContainer: { flex: 1 },
    infoTitle: { fontSize: rf(1.7), fontWeight: '700' },
    infoSubtitle: { fontSize: rf(1.4), marginTop: rh(0.5) },
    inputSection: { marginHorizontal: rw(4), marginTop: rh(2) },
    label: { fontSize: rf(1.6), fontWeight: '600', marginBottom: rh(1) },
    input: {
        borderWidth: 1,
        borderRadius: rw(2),
        paddingHorizontal: rw(4),
        paddingVertical: rh(1.5),
        fontSize: rf(1.5),
    },
    textArea: {
        borderWidth: 1,
        borderRadius: rw(2),
        paddingHorizontal: rw(4),
        paddingVertical: rh(1.5),
        fontSize: rf(1.5),
        textAlignVertical: 'top',
        minHeight: rh(15),
    },
    selector: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        borderWidth: 1,
        borderRadius: rw(2),
        paddingHorizontal: rw(4),
        paddingVertical: rh(1.5),
    },
    selectorText: { fontSize: rf(1.5), flex: 1 },
    criticalityDisplay: { flexDirection: 'row', alignItems: 'center', gap: rw(2) },
    criticalityDot: { width: rw(3), height: rw(3), borderRadius: rw(1.5) },
    labelRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: rh(1),
    },
    expiryHelper: {
        fontSize: rf(1.2),
        fontWeight: '600',
    },
    dateSelector: {
        flexDirection: 'row',
        alignItems: 'center',
        borderWidth: 1,
        borderRadius: rw(2),
        paddingHorizontal: rw(4),
        paddingVertical: rh(1.5),
        gap: rw(2),
    },
    dateSelectorText: {
        fontSize: rf(1.5),
        flex: 1,
    },
    addAttachmentButton: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        borderWidth: 1,
        borderRadius: rw(2),
        paddingHorizontal: rw(3.5),
        paddingVertical: rh(1.3),
    },
    addAttachmentText: {
        fontSize: rf(1.4),
        flex: 1,
        marginLeft: rw(2),
    },
    attachmentPreview: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        borderWidth: 1.5,
        borderRadius: rw(2),
        paddingHorizontal: rw(3),
        paddingVertical: rh(1.2),
        marginTop: rh(1),
    },
    attachmentPreviewContent: {
        flexDirection: 'row',
        alignItems: 'center',
        flex: 1,
    },
    attachmentPreviewIcon: {
        width: rw(11),
        height: rw(11),
        borderRadius: rw(2),
        justifyContent: 'center',
        alignItems: 'center',
    },
    attachmentPreviewText: {
        flex: 1,
        marginLeft: rw(3),
    },
    attachmentFileName: {
        fontSize: rf(1.4),
        fontWeight: '600',
        marginBottom: rh(0.3),
    },
    attachmentFileType: {
        fontSize: rf(1.2),
    },
    removeAttachmentButton: {
        padding: rw(1),
    },
    actionSection: {
        flexDirection: 'row',
        gap: rw(3),
        marginHorizontal: rw(4),
        marginTop: rh(3),
    },
    draftButton: {
        flex: 1,
        flexDirection: 'row',
        justifyContent: 'center',
        alignItems: 'center',
        gap: rw(2),
        borderWidth: 1.5,
        borderRadius: rw(3),
        paddingVertical: rh(1.8),
    },
    draftButtonText: { fontSize: rf(1.6), fontWeight: '700' },
    publishButton: {
        flex: 1,
        flexDirection: 'row',
        justifyContent: 'center',
        alignItems: 'center',
        gap: rw(2),
        borderRadius: rw(3),
        paddingVertical: rh(1.8),
    },
    publishButtonText: { color: '#FFFFFF', fontSize: rf(1.6), fontWeight: '700' },
    modalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.5)',
        justifyContent: 'center',
        alignItems: 'center',
    },
    modalBackdrop: {
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
    },
    modalContent: {
        width: '85%',
        maxHeight: '70%',
        borderRadius: rw(4),
        padding: rw(4),
    },
    modalTitle: { fontSize: rf(2), fontWeight: '700', marginBottom: rh(2) },
    modalOption: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingVertical: rh(1.5),
        borderBottomWidth: 1,
    },
    modalOptionText: { fontSize: rf(1.6), fontWeight: '500' },
    criticalityModalOption: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingVertical: rh(1.5),
        paddingHorizontal: rw(2),
        borderBottomWidth: 1,
    },
    criticalityOptionContent: {
        flexDirection: 'row',
        alignItems: 'center',
        flex: 1,
    },
    criticalityTextContainer: {
        flex: 1,
        marginLeft: rw(2),
    },
    criticalityDescription: {
        fontSize: rf(1.1),
        marginTop: rh(0.3),
    },
    attachmentModalOption: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingVertical: rh(1.5),
        paddingHorizontal: rw(2),
        borderBottomWidth: 1,
    },
    attachmentModalOptionContent: {
        flexDirection: 'row',
        alignItems: 'center',
        flex: 1,
    },
    attachmentIconContainer: {
        width: rw(10),
        height: rw(10),
        borderRadius: rw(2),
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: rw(3),
    },
    attachmentModalText: {
        fontSize: rf(1.4),
        fontWeight: '500',
    },
    modalCloseButton: {
        marginTop: rh(2),
        paddingVertical: rh(1.5),
        borderRadius: rw(2),
        alignItems: 'center',
    },
    modalCloseText: { color: '#FFFFFF', fontSize: rf(1.6), fontWeight: '700' },
    datePickerModal: {
        width: rw(90),
        borderRadius: rw(3),
        overflow: 'hidden',
    },
    datePickerHeader: {
        flexDirection: 'row',
        justifyContent: 'flex-end',
        padding: rw(4),
        borderBottomWidth: 1,
        borderBottomColor: 'rgba(255, 255, 255, 0.1)',
    },
    datePickerButton: {
        fontSize: rf(1.6),
        fontWeight: '600',
    },
});

export default HodDraftNoticeScreen;