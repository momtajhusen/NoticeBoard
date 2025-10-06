import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, TextInput, Alert, Modal, ActivityIndicator, Platform } from 'react-native';
import { useTheme } from '../../themes/ThemeContext';
import { rw, rh, rf } from '../../constants/responsive';
import { Ionicons } from '@expo/vector-icons';
import { createNotice, getCategories } from '../../services';
import * as DocumentPicker from 'expo-document-picker';
import * as ImagePicker from 'expo-image-picker';
import DateTimePicker from '@react-native-community/datetimepicker';

const LecturerDraftNoticeScreen = ({ navigation }) => {
    const { theme } = useTheme();
    const [loading, setLoading] = useState(false);
    const [categoriesLoading, setCategoriesLoading] = useState(true);

    const getDefaultExpiryDate = () => {
        const date = new Date();
        date.setDate(date.getDate() + 10);
        const day = String(date.getDate()).padStart(2, '0');
        const month = String(date.getMonth() + 1).padStart(2, '0');
        const year = date.getFullYear();
        return `${day}-${month}-${year}`;
    };

    const [noticeForm, setNoticeForm] = useState({
        title: '',
        content: '',
        category: '',
        customCategory: '',
        criticality: '',
        expiryDate: getDefaultExpiryDate(),
        language: 'english',
        semester: [],
        section: [],
        attachmentType: '',
        attachment: null,
    });

    const [errors, setErrors] = useState({});
    const [showCategoryModal, setShowCategoryModal] = useState(false);
    const [showCriticalityModal, setShowCriticalityModal] = useState(false);
    const [showLanguageModal, setShowLanguageModal] = useState(false);
    const [showSemesterModal, setShowSemesterModal] = useState(false);
    const [showSectionModal, setShowSectionModal] = useState(false);
    const [showDatePicker, setShowDatePicker] = useState(false);
    const [showAttachmentModal, setShowAttachmentModal] = useState(false);
    const [selectedDate, setSelectedDate] = useState(new Date());

    const [categories, setCategories] = useState([]);
    const [categoryMap, setCategoryMap] = useState({});
    const [categoryDescriptions, setCategoryDescriptions] = useState({});

    const criticalityLevels = [
        { 
            label: 'High', 
            value: 'high', 
            color: '#FF4444'
        },
        { 
            label: 'Moderate', 
            value: 'moderate', 
            color: '#FFB800'
        },
        { 
            label: 'Low', 
            value: 'low', 
            color: '#00C853'
        },
    ];
    
    const languages = [
        { label: 'English', value: 'english' },
        { label: 'Kannada', value: 'kannada' },
        { label: 'Hindi', value: 'hindi' },
    ];

    const semesters = ['1', '2', '3', '4', '5', '6', '7', '8'];
    const sections = ['A', 'B', 'C', 'D'];

    const attachmentTypes = [
        { icon: 'image-outline', label: 'Image', value: 'image', mimeTypes: ['image/*'] },
        { icon: 'videocam-outline', label: 'Video', value: 'video', mimeTypes: ['video/*'] },
        { icon: 'volume-high-outline', label: 'Audio', value: 'audio', mimeTypes: ['audio/*'] },
        { icon: 'document-text-outline', label: 'PDF', value: 'pdf', mimeTypes: ['application/pdf'] },
        { icon: 'document-outline', label: 'Text', value: 'text', mimeTypes: ['text/*'] },
        { icon: 'grid-outline', label: 'CSV', value: 'csv', mimeTypes: ['text/csv'] },
    ];

    useEffect(() => {
        fetchCategories();
    }, []);

    const fetchCategories = async () => {
        try {
            setCategoriesLoading(true);
            const response = await getCategories();
            
            if (response.data.success) {
                const categoryNames = response.data.data.map(cat => cat.name);
                const idMap = {};
                const descMap = {};
                
                response.data.data.forEach(cat => {
                    idMap[cat.name] = cat.id;
                    // Add description for Emergency category
                    if (cat.name.toLowerCase() === 'emergency') {
                        descMap[cat.name] = 'Published directly without HOD approval';
                    } else {
                        descMap[cat.name] = 'Requires HOD approval first';
                    }
                });
                
                // Add description for Custom category
                descMap['Custom'] = 'Create your own category';
                
                setCategories([...categoryNames, 'Custom']);
                setCategoryMap(idMap);
                setCategoryDescriptions(descMap);
            }
        } catch (error) {
            const defaultCategories = ['Academic', 'Cultural', 'Exam POV', 'Emergency', 'Custom'];
            const defaultDescriptions = {
                'Academic': 'Requires HOD approval first',
                'Cultural': 'Requires HOD approval first',
                'Exam POV': 'Requires HOD approval first',
                'Emergency': 'Published directly without HOD approval',
                'Custom': 'Create your own category'
            };
            
            setCategories(defaultCategories);
            setCategoryDescriptions(defaultDescriptions);
            Alert.alert(
                'Warning',
                'Failed to load categories from server. Using default categories.',
                [{ text: 'OK' }]
            );
        } finally {
            setCategoriesLoading(false);
        }
    };

    const getCriticalityColor = (criticality) => {
        const level = criticalityLevels.find(l => l.value === criticality);
        return level ? level.color : theme.subtext;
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
            
            setNoticeForm({ ...noticeForm, expiryDate: formattedDate });
            if (errors.expiryDate) {
                setErrors({ ...errors, expiryDate: null });
            }
        }
    };

    const getDaysUntilExpiry = () => {
        if (!noticeForm.expiryDate) return null;
        
        const [day, month, year] = noticeForm.expiryDate.split('-').map(Number);
        const expiryDate = new Date(year, month - 1, day);
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        expiryDate.setHours(0, 0, 0, 0);
        
        const diffTime = expiryDate - today;
        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
        
        return diffDays;
    };

    const handleDatePickerOpen = () => {
        if (noticeForm.expiryDate) {
            const [day, month, year] = noticeForm.expiryDate.split('-').map(Number);
            setSelectedDate(new Date(year, month - 1, day));
        } else {
            const tomorrow = new Date();
            tomorrow.setDate(tomorrow.getDate() + 1);
            setSelectedDate(tomorrow);
        }
        setShowDatePicker(true);
    };

    const handleSemesterToggle = (sem) => {
        setNoticeForm(prev => ({
            ...prev,
            semester: prev.semester.includes(sem)
                ? prev.semester.filter(s => s !== sem)
                : [...prev.semester, sem]
        }));
        if (errors.semester) {
            setErrors(prev => ({ ...prev, semester: null }));
        }
    };

    const handleSectionToggle = (sec) => {
        setNoticeForm(prev => ({
            ...prev,
            section: prev.section.includes(sec)
                ? prev.section.filter(s => s !== sec)
                : [...prev.section, sec]
        }));
        if (errors.section) {
            setErrors(prev => ({ ...prev, section: null }));
        }
    };

    const handleAttachmentPick = async () => {
        // This function is no longer needed as attachment picking is now handled in the modal
    };

    const validateForm = () => {
        const newErrors = {};

        if (!noticeForm.title.trim()) newErrors.title = 'Notice title is required';
        if (!noticeForm.content.trim()) newErrors.content = 'Notice content is required';
        if (!noticeForm.category) newErrors.category = 'Please select a category';
        if (noticeForm.category === 'Custom' && !noticeForm.customCategory.trim()) {
            newErrors.customCategory = 'Custom category name is required';
        }
        if (!noticeForm.criticality) newErrors.criticality = 'Please select criticality level';
        
        if (!noticeForm.expiryDate) {
            newErrors.expiryDate = 'Expiry date is required';
        } else {
            const dateRegex = /^\d{2}-\d{2}-\d{4}$/;
            if (!dateRegex.test(noticeForm.expiryDate)) {
                newErrors.expiryDate = 'Date must be in DD-MM-YYYY format';
            } else {
                const [day, month, year] = noticeForm.expiryDate.split('-').map(Number);
                const expiryDate = new Date(year, month - 1, day);
                const today = new Date();
                today.setHours(0, 0, 0, 0);
                
                if (expiryDate < today) {
                    newErrors.expiryDate = 'Expiry date must be in the future';
                }
            }
        }

        if (noticeForm.semester.length === 0) newErrors.semester = 'Please select at least one semester';
        if (noticeForm.section.length === 0) newErrors.section = 'Please select at least one section';

        setErrors(newErrors);
        
        if (Object.keys(newErrors).length > 0) {
            Alert.alert('Validation Error', 'Please fill in all required fields correctly.', [{ text: 'OK' }]);
        }

        return Object.keys(newErrors).length === 0;
    };

    const handleSubmit = async () => {
        if (!validateForm()) return;

        const isEmergency = noticeForm.category === 'Emergency';

        Alert.alert(
            'Confirm Submission',
            isEmergency 
                ? 'This is an Emergency notice. It will be sent directly to students without HOD approval. Continue?'
                : 'Submit notice for HOD approval?',
            [
                { text: 'Cancel', style: 'cancel' },
                {
                    text: 'Submit',
                    style: 'default',
                    onPress: async () => {
                        try {
                            setLoading(true);

                            const formData = new FormData();
                            formData.append('title', noticeForm.title.trim());
                            formData.append('content', noticeForm.content.trim());
                            
                            if (noticeForm.category === 'Custom') {
                                formData.append('category_name', noticeForm.customCategory.trim());
                            } else if (categoryMap[noticeForm.category]) {
                                formData.append('category_id', categoryMap[noticeForm.category]);
                            } else {
                                formData.append('category_name', noticeForm.category);
                            }
                            
                            const criticalityMap = {
                                'high': 'high',
                                'moderate': 'medium',
                                'low': 'low'
                            };
                            formData.append('criticality', criticalityMap[noticeForm.criticality] || noticeForm.criticality);
                            
                            const [day, month, year] = noticeForm.expiryDate.split('-');
                            formData.append('expiry_date', `${year}-${month}-${day}`);
                            formData.append('language', noticeForm.language);
                            
                            noticeForm.semester.forEach((sem, index) => {
                                formData.append(`target_semesters[${index}]`, parseInt(sem));
                            });
                            noticeForm.section.forEach((sec, index) => {
                                formData.append(`target_sections[${index}]`, sec);
                            });

                            if (noticeForm.attachment) {
                                formData.append('notice_type', noticeForm.attachmentType);
                                const file = {
                                    uri: noticeForm.attachment.uri,
                                    type: noticeForm.attachment.mimeType || noticeForm.attachment.type,
                                    name: noticeForm.attachment.name || `attachment.${noticeForm.attachmentType}`,
                                };
                                formData.append('file', file);
                            } else {
                                formData.append('notice_type', 'text');
                            }

                            formData.append('is_emergency', isEmergency ? '1' : '0');

                            const response = await createNotice(formData);

                            if (response.data.success) {
                                setNoticeForm({
                                    title: '',
                                    content: '',
                                    category: '',
                                    customCategory: '',
                                    criticality: '',
                                    expiryDate: getDefaultExpiryDate(),
                                    language: 'english',
                                    semester: [],
                                    section: [],
                                    attachmentType: '',
                                    attachment: null,
                                });
                                
                                setErrors({});
                                
                                Alert.alert(
                                    'Success',
                                    isEmergency
                                        ? 'Emergency notice has been published directly to students!'
                                        : 'Notice has been sent to HOD for approval. You will be notified once it is reviewed.',
                                    [{ text: 'OK', onPress: () => navigation.goBack() }]
                                );
                            } else {
                                Alert.alert('Submission Failed', response.data.message || 'Failed to submit notice. Please try again.', [{ text: 'OK' }]);
                            }
                        } catch (error) {
                            let errorTitle = 'Submission Failed';
                            let errorMessage = 'An unexpected error occurred. Please try again.';

                            if (error.response?.status === 422) {
                                errorTitle = 'Validation Error';
                                const errors = error.response?.data?.errors;
                                if (errors) {
                                    const errorMessages = Object.values(errors).flat();
                                    errorMessage = errorMessages.join('\n');
                                } else {
                                    errorMessage = error.response?.data?.message || 'Please check your input and try again.';
                                }
                            } else if (error.response?.status === 500) {
                                errorTitle = 'Server Error';
                                errorMessage = 'The server encountered an error. Please contact support if this persists.';
                            } else if (error.response?.status === 401 || error.response?.status === 403) {
                                errorTitle = 'Authorization Error';
                                errorMessage = 'You do not have permission to perform this action. Please log in again.';
                            } else if (!error.response) {
                                errorTitle = 'Network Error';
                                errorMessage = 'Unable to connect to the server. Please check your internet connection.';
                            } else {
                                errorMessage = error.response?.data?.message || error.message || errorMessage;
                            }
                            
                            Alert.alert(errorTitle, errorMessage, [{ text: 'OK' }]);
                        } finally {
                            setLoading(false);
                        }
                    }
                },
            ]
        );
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
            <View style={[styles.header, { backgroundColor: theme.background }]}>
                <View style={styles.headerContent}>
                    <View style={styles.headerLeft}>
                        <View style={[styles.iconContainer, { backgroundColor: theme.accent + '15' }]}>
                            <Ionicons name="document-text" size={rf(2.5)} color={theme.accent} />
                        </View>
                        <View>
                            <Text style={[styles.headerTitle, { color: theme.text }]}>Create New Notice</Text>
                        </View>
                    </View>
                </View>
            </View>

            <ScrollView showsVerticalScrollIndicator={false}>
                <View style={styles.content}>
                    {/* Title Input */}
                    <View style={styles.inputContainer}>
                        <Text style={[styles.label, { color: theme.text }]}>Notice Title *</Text>
                        <TextInput
                            style={[styles.input, { backgroundColor: theme.secondary, color: theme.text, borderColor: errors.title ? '#FF4444' : theme.border }]}
                            value={noticeForm.title}
                            onChangeText={(text) => {
                                setNoticeForm({ ...noticeForm, title: text });
                                if (errors.title) setErrors({ ...errors, title: null });
                            }}
                            placeholder="Enter notice title"
                            placeholderTextColor={theme.subtext}
                            editable={!loading}
                        />
                        {errors.title && (
                            <Text style={styles.errorText}>
                                <Ionicons name="alert-circle" size={rf(1.3)} color="#FF4444" /> {errors.title}
                            </Text>
                        )}
                    </View>

                    {/* Content Input */}
                    <View style={styles.inputContainer}>
                        <Text style={[styles.label, { color: theme.text }]}>Notice Content *</Text>
                        <TextInput
                            style={[styles.textArea, { backgroundColor: theme.secondary, color: theme.text, borderColor: errors.content ? '#FF4444' : theme.border }]}
                            value={noticeForm.content}
                            onChangeText={(text) => {
                                setNoticeForm({ ...noticeForm, content: text });
                                if (errors.content) setErrors({ ...errors, content: null });
                            }}
                            placeholder="Enter notice content"
                            placeholderTextColor={theme.subtext}
                            multiline
                            numberOfLines={6}
                            textAlignVertical="top"
                            editable={!loading}
                        />
                        {errors.content && (
                            <Text style={styles.errorText}>
                                <Ionicons name="alert-circle" size={rf(1.3)} color="#FF4444" /> {errors.content}
                            </Text>
                        )}
                    </View>

                    {/* Category Selection */}
                    <View style={styles.inputContainer}>
                        <Text style={[styles.label, { color: theme.text }]}>Category *</Text>
                        <TouchableOpacity
                            style={[styles.selector, { backgroundColor: theme.secondary, borderColor: errors.category ? '#FF4444' : theme.border }]}
                            onPress={() => {
                                if (!loading) {
                                    setShowCategoryModal(true);
                                    if (errors.category) setErrors({ ...errors, category: null });
                                }
                            }}
                            disabled={loading}
                        >
                            <Text style={[styles.selectorText, { color: noticeForm.category ? theme.text : theme.subtext }]}>
                                {noticeForm.category || 'Select Category'}
                            </Text>
                            <Ionicons name="chevron-down" size={rf(1.8)} color={theme.subtext} />
                        </TouchableOpacity>
                        {errors.category && (
                            <Text style={styles.errorText}>
                                <Ionicons name="alert-circle" size={rf(1.3)} color="#FF4444" /> {errors.category}
                            </Text>
                        )}
                    </View>

                    {/* Custom Category Input */}
                    {noticeForm.category === 'Custom' && (
                        <View style={styles.inputContainer}>
                            <Text style={[styles.label, { color: theme.text }]}>Custom Category Name *</Text>
                            <TextInput
                                style={[styles.input, { backgroundColor: theme.secondary, color: theme.text, borderColor: errors.customCategory ? '#FF4444' : theme.border }]}
                                value={noticeForm.customCategory}
                                onChangeText={(text) => {
                                    setNoticeForm({ ...noticeForm, customCategory: text });
                                    if (errors.customCategory) setErrors({ ...errors, customCategory: null });
                                }}
                                placeholder="Enter custom category"
                                placeholderTextColor={theme.subtext}
                                editable={!loading}
                            />
                            {errors.customCategory && (
                                <Text style={styles.errorText}>
                                    <Ionicons name="alert-circle" size={rf(1.3)} color="#FF4444" /> {errors.customCategory}
                                </Text>
                            )}
                        </View>
                    )}

                    {/* Criticality Selection */}
                    <View style={styles.inputContainer}>
                        <Text style={[styles.label, { color: theme.text }]}>Criticality Level *</Text>
                        <TouchableOpacity
                            style={[styles.selector, { backgroundColor: theme.secondary, borderColor: errors.criticality ? '#FF4444' : theme.border }]}
                            onPress={() => {
                                if (!loading) {
                                    setShowCriticalityModal(true);
                                    if (errors.criticality) setErrors({ ...errors, criticality: null });
                                }
                            }}
                            disabled={loading}
                        >
                            <View style={styles.criticalityDisplay}>
                                {noticeForm.criticality && (
                                    <View style={[styles.criticalityDot, { backgroundColor: getCriticalityColor(noticeForm.criticality) }]} />
                                )}
                                <Text style={[styles.selectorText, { color: noticeForm.criticality ? theme.text : theme.subtext }]}>
                                    {noticeForm.criticality 
                                        ? criticalityLevels.find(l => l.value === noticeForm.criticality)?.label
                                        : 'Select Criticality Level'}
                                </Text>
                            </View>
                            <Ionicons name="chevron-down" size={rf(1.8)} color={theme.subtext} />
                        </TouchableOpacity>
                        {errors.criticality && (
                            <Text style={styles.errorText}>
                                <Ionicons name="alert-circle" size={rf(1.3)} color="#FF4444" /> {errors.criticality}
                            </Text>
                        )}
                    </View>

                    {/* Expiry Date */}
                    <View style={styles.inputContainer}>
                        <View style={styles.labelRow}>
                            <Text style={[styles.label, { color: theme.text }]}>Expiry Date *</Text>
                            {noticeForm.expiryDate && getDaysUntilExpiry() !== null && (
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
                            style={[styles.dateSelector, { backgroundColor: theme.secondary, borderColor: errors.expiryDate ? '#FF4444' : theme.border }]}
                            onPress={() => !loading && handleDatePickerOpen()}
                            disabled={loading}
                        >
                            <Ionicons name="calendar-outline" size={rf(2)} color={theme.accent} />
                            <Text style={[styles.dateSelectorText, { color: noticeForm.expiryDate ? theme.text : theme.subtext }]}>
                                {noticeForm.expiryDate || 'Select Expiry Date'}
                            </Text>
                        </TouchableOpacity>
                        {errors.expiryDate && (
                            <Text style={styles.errorText}>
                                <Ionicons name="alert-circle" size={rf(1.3)} color="#FF4444" /> {errors.expiryDate}
                            </Text>
                        )}
                    </View>

                    {/* Language Selection */}
                    <View style={styles.inputContainer}>
                        <Text style={[styles.label, { color: theme.text }]}>Language</Text>
                        <TouchableOpacity
                            style={[styles.selector, { backgroundColor: theme.secondary, borderColor: theme.border }]}
                            onPress={() => !loading && setShowLanguageModal(true)}
                            disabled={loading}
                        >
                            <Text style={[styles.selectorText, { color: theme.text }]}>
                                {languages.find(l => l.value === noticeForm.language)?.label || noticeForm.language}
                            </Text>
                            <Ionicons name="chevron-down" size={rf(1.8)} color={theme.subtext} />
                        </TouchableOpacity>
                    </View>

                    {/* Semester Selection */}
                    <View style={styles.inputContainer}>
                        <Text style={[styles.label, { color: theme.text }]}>Target Semester(s) *</Text>
                        <TouchableOpacity
                            style={[styles.selector, { backgroundColor: theme.secondary, borderColor: errors.semester ? '#FF4444' : theme.border }]}
                            onPress={() => !loading && setShowSemesterModal(true)}
                            disabled={loading}
                        >
                            <Text style={[styles.selectorText, { color: noticeForm.semester.length > 0 ? theme.text : theme.subtext }]}>
                                {noticeForm.semester.length > 0 
                                    ? `Semester ${noticeForm.semester.join(', ')}`
                                    : 'Select Semester(s)'}
                            </Text>
                            <Ionicons name="chevron-down" size={rf(1.8)} color={theme.subtext} />
                        </TouchableOpacity>
                        {errors.semester && (
                            <Text style={styles.errorText}>
                                <Ionicons name="alert-circle" size={rf(1.3)} color="#FF4444" /> {errors.semester}
                            </Text>
                        )}
                    </View>

                    {/* Section Selection */}
                    <View style={styles.inputContainer}>
                        <Text style={[styles.label, { color: theme.text }]}>Target Section(s) *</Text>
                        <TouchableOpacity
                            style={[styles.selector, { backgroundColor: theme.secondary, borderColor: errors.section ? '#FF4444' : theme.border }]}
                            onPress={() => !loading && setShowSectionModal(true)}
                            disabled={loading}
                        >
                            <Text style={[styles.selectorText, { color: noticeForm.section.length > 0 ? theme.text : theme.subtext }]}>
                                {noticeForm.section.length > 0 
                                    ? `Section ${noticeForm.section.join(', ')}`
                                    : 'Select Section(s)'}
                            </Text>
                            <Ionicons name="chevron-down" size={rf(1.8)} color={theme.subtext} />
                        </TouchableOpacity>
                        {errors.section && (
                            <Text style={styles.errorText}>
                                <Ionicons name="alert-circle" size={rf(1.3)} color="#FF4444" /> {errors.section}
                            </Text>
                        )}
                    </View>

                    {/* Add Attachment Button */}
                    <View style={styles.inputContainer}>
                        <Text style={[styles.label, { color: theme.text }]}>Attachment (Optional)</Text>
                        <TouchableOpacity
                            style={[styles.addAttachmentButton, { backgroundColor: theme.secondary, borderColor: theme.border }]}
                            onPress={() => !loading && setShowAttachmentModal(true)}
                            disabled={loading}
                        >
                            <Ionicons name="add-circle-outline" size={rf(2)} color={theme.accent} />
                            <Text style={[styles.addAttachmentText, { color: theme.text }]}>
                                {noticeForm.attachment 
                                    ? `${attachmentTypes.find(t => t.value === noticeForm.attachmentType)?.label} attached`
                                    : 'Add Attachment'}
                            </Text>
                            <Ionicons name="chevron-forward" size={rf(1.8)} color={theme.subtext} />
                        </TouchableOpacity>

                        {/* Show selected attachment details */}
                        {noticeForm.attachment && (
                            <View style={[styles.attachmentPreview, { backgroundColor: theme.accent + '10', borderColor: theme.accent }]}>
                                <View style={styles.attachmentPreviewContent}>
                                    <View style={[styles.attachmentPreviewIcon, { backgroundColor: theme.accent + '20' }]}>
                                        <Ionicons 
                                            name={attachmentTypes.find(t => t.value === noticeForm.attachmentType)?.icon || 'document-outline'} 
                                            size={rf(2)} 
                                            color={theme.accent} 
                                        />
                                    </View>
                                    <View style={styles.attachmentPreviewText}>
                                        <Text style={[styles.attachmentFileName, { color: theme.text }]} numberOfLines={1}>
                                            {noticeForm.attachment.name || 'Attached File'}
                                        </Text>
                                        <Text style={[styles.attachmentFileType, { color: theme.subtext }]}>
                                            {attachmentTypes.find(t => t.value === noticeForm.attachmentType)?.label}
                                            {noticeForm.attachment.size && ` • ${(noticeForm.attachment.size / 1024).toFixed(1)} KB`}
                                        </Text>
                                    </View>
                                </View>
                                <TouchableOpacity
                                    style={styles.removeAttachmentButton}
                                    onPress={() => {
                                        setNoticeForm({ ...noticeForm, attachment: null, attachmentType: '' });
                                    }}
                                >
                                    <Ionicons name="close-circle" size={rf(2.2)} color="#FF4444" />
                                </TouchableOpacity>
                            </View>
                        )}
                    </View>

                    {/* Submit Button */}
                    <TouchableOpacity
                        style={[styles.submitButton, { backgroundColor: loading ? theme.border : theme.accent }]}
                        onPress={handleSubmit}
                        disabled={loading}
                    >
                        {loading ? (
                            <ActivityIndicator color="#FFFFFF" />
                        ) : (
                            <>
                                <Ionicons name="send" size={rf(1.8)} color="#FFFFFF" />
                                <Text style={styles.submitButtonText}>Submit Notice</Text>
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
            <Modal
                visible={showAttachmentModal}
                transparent
                animationType="fade"
                onRequestClose={() => setShowAttachmentModal(false)}
            >
                <View style={styles.modalOverlay}>
                    <TouchableOpacity
                        style={styles.modalBackdrop}
                        activeOpacity={1}
                        onPress={() => setShowAttachmentModal(false)}
                    />
                    <View style={[styles.modalContent, { backgroundColor: theme.secondary }]}>
                        <Text style={[styles.modalTitle, { color: theme.text }]}>Select Attachment Type</Text>
                        <ScrollView showsVerticalScrollIndicator={false}>
                            {attachmentTypes.map((type) => (
                                <TouchableOpacity
                                    key={type.value}
                                    style={[
                                        styles.attachmentModalOption,
                                        { borderBottomColor: theme.border },
                                        noticeForm.attachmentType === type.value && { backgroundColor: theme.accent + '10' }
                                    ]}
                                    onPress={async () => {
                                        setNoticeForm({ ...noticeForm, attachmentType: type.value, attachment: null });
                                        setShowAttachmentModal(false);
                                        
                                        // Immediately open file picker after selection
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
                                                        setNoticeForm(prev => ({ ...prev, attachment: result.assets[0] }));
                                                        Alert.alert('Success', 'Image attached successfully');
                                                    }
                                                } else {
                                                    const result = await DocumentPicker.getDocumentAsync({
                                                        type: type.mimeTypes || '*/*',
                                                    });

                                                    if (result.type === 'success') {
                                                        setNoticeForm(prev => ({ ...prev, attachment: result }));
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
                                    {noticeForm.attachmentType === type.value && (
                                        <Ionicons name="checkmark" size={rf(2)} color={theme.accent} />
                                    )}
                                </TouchableOpacity>
                            ))}
                        </ScrollView>
                    </View>
                </View>
            </Modal>

            {/* Category Modal */}
            <Modal
                visible={showCategoryModal}
                transparent
                animationType="fade"
                onRequestClose={() => setShowCategoryModal(false)}
            >
                <View style={styles.modalOverlay}>
                    <TouchableOpacity
                        style={styles.modalBackdrop}
                        activeOpacity={1}
                        onPress={() => setShowCategoryModal(false)}
                    />
                    <View style={[styles.modalContent, { backgroundColor: theme.secondary }]}>
                        <Text style={[styles.modalTitle, { color: theme.text }]}>Select Category</Text>
                        <ScrollView showsVerticalScrollIndicator={false}>
                            {categories.map((category) => (
                                <TouchableOpacity
                                    key={category}
                                    style={[
                                        styles.categoryModalOption,
                                        { borderBottomColor: theme.border },
                                        noticeForm.category === category && { backgroundColor: theme.accent + '10' }
                                    ]}
                                    onPress={() => {
                                        setNoticeForm({ ...noticeForm, category });
                                        setShowCategoryModal(false);
                                    }}
                                >
                                    <View style={styles.categoryOptionContent}>
                                        <View style={styles.categoryTextContainer}>
                                            <Text style={[
                                                styles.modalOptionText,
                                                { color: noticeForm.category === category ? theme.accent : theme.text }
                                            ]}>
                                                {category}
                                            </Text>
                                            {categoryDescriptions[category] && (
                                                <Text style={[styles.categoryDescription, { color: theme.subtext }]}>
                                                    {categoryDescriptions[category]}
                                                </Text>
                                            )}
                                        </View>
                                    </View>
                                    {noticeForm.category === category && (
                                        <Ionicons name="checkmark" size={rf(2)} color={theme.accent} />
                                    )}
                                </TouchableOpacity>
                            ))}
                        </ScrollView>
                    </View>
                </View>
            </Modal>

            {/* Criticality Modal */}
            <Modal
                visible={showCriticalityModal}
                transparent
                animationType="fade"
                onRequestClose={() => setShowCriticalityModal(false)}
            >
                <View style={styles.modalOverlay}>
                    <TouchableOpacity
                        style={styles.modalBackdrop}
                        activeOpacity={1}
                        onPress={() => setShowCriticalityModal(false)}
                    />
                    <View style={[styles.modalContent, { backgroundColor: theme.secondary }]}>
                        <Text style={[styles.modalTitle, { color: theme.text }]}>Select Criticality Level</Text>
                        <ScrollView>
                            {criticalityLevels.map((level) => (
                                <TouchableOpacity
                                    key={level.value}
                                    style={[
                                        styles.modalOption,
                                        { borderBottomColor: theme.border },
                                        noticeForm.criticality === level.value && { backgroundColor: theme.accent + '10' }
                                    ]}
                                    onPress={() => {
                                        setNoticeForm({ ...noticeForm, criticality: level.value });
                                        setShowCriticalityModal(false);
                                    }}
                                >
                                    <View style={styles.criticalityOption}>
                                        <View style={[styles.criticalityDot, { backgroundColor: level.color }]} />
                                        <Text style={[styles.modalOptionText, { color: theme.text }]}>
                                            {level.label}
                                        </Text>
                                    </View>
                                    {noticeForm.criticality === level.value && (
                                        <Ionicons name="checkmark" size={rf(2)} color={theme.accent} />
                                    )}
                                </TouchableOpacity>
                            ))}
                        </ScrollView>
                    </View>
                </View>
            </Modal>

            {/* Language Modal */}
            <Modal
                visible={showLanguageModal}
                transparent
                animationType="fade"
                onRequestClose={() => setShowLanguageModal(false)}
            >
                <View style={styles.modalOverlay}>
                    <TouchableOpacity
                        style={styles.modalBackdrop}
                        activeOpacity={1}
                        onPress={() => setShowLanguageModal(false)}
                    />
                    <View style={[styles.modalContent, { backgroundColor: theme.secondary }]}>
                        <Text style={[styles.modalTitle, { color: theme.text }]}>Select Language</Text>
                        <ScrollView>
                            {languages.map((language) => (
                                <TouchableOpacity
                                    key={language.value}
                                    style={[
                                        styles.modalOption,
                                        { borderBottomColor: theme.border },
                                        noticeForm.language === language.value && { backgroundColor: theme.accent + '10' }
                                    ]}
                                    onPress={() => {
                                        setNoticeForm({ ...noticeForm, language: language.value });
                                        setShowLanguageModal(false);
                                    }}
                                >
                                    <Text style={[
                                        styles.modalOptionText,
                                        { color: noticeForm.language === language.value ? theme.accent : theme.text }
                                    ]}>
                                        {language.label}
                                    </Text>
                                    {noticeForm.language === language.value && (
                                        <Ionicons name="checkmark" size={rf(2)} color={theme.accent} />
                                    )}
                                </TouchableOpacity>
                            ))}
                        </ScrollView>
                    </View>
                </View>
            </Modal>

            {/* Semester Modal */}
            <Modal
                visible={showSemesterModal}
                transparent
                animationType="fade"
                onRequestClose={() => setShowSemesterModal(false)}
            >
                <View style={styles.modalOverlay}>
                    <TouchableOpacity
                        style={styles.modalBackdrop}
                        activeOpacity={1}
                        onPress={() => setShowSemesterModal(false)}
                    />
                    <View style={[styles.modalContent, { backgroundColor: theme.secondary }]}>
                        <Text style={[styles.modalTitle, { color: theme.text }]}>Select Semester(s)</Text>
                        <ScrollView>
                            {semesters.map((semester) => (
                                <TouchableOpacity
                                    key={semester}
                                    style={[
                                        styles.modalOption,
                                        { borderBottomColor: theme.border },
                                        noticeForm.semester.includes(semester) && { backgroundColor: theme.accent + '10' }
                                    ]}
                                    onPress={() => handleSemesterToggle(semester)}
                                >
                                    <Text style={[
                                        styles.modalOptionText,
                                        { color: noticeForm.semester.includes(semester) ? theme.accent : theme.text }
                                    ]}>
                                        Semester {semester}
                                    </Text>
                                    {noticeForm.semester.includes(semester) && (
                                        <Ionicons name="checkmark" size={rf(2)} color={theme.accent} />
                                    )}
                                </TouchableOpacity>
                            ))}
                        </ScrollView>
                        <TouchableOpacity
                            style={[styles.modalButton, { backgroundColor: theme.accent }]}
                            onPress={() => setShowSemesterModal(false)}
                        >
                            <Text style={styles.modalButtonText}>Done</Text>
                        </TouchableOpacity>
                    </View>
                </View>
            </Modal>

            {/* Section Modal */}
            <Modal
                visible={showSectionModal}
                transparent
                animationType="fade"
                onRequestClose={() => setShowSectionModal(false)}
            >
                <View style={styles.modalOverlay}>
                    <TouchableOpacity
                        style={styles.modalBackdrop}
                        activeOpacity={1}
                        onPress={() => setShowSectionModal(false)}
                    />
                    <View style={[styles.modalContent, { backgroundColor: theme.secondary }]}>
                        <Text style={[styles.modalTitle, { color: theme.text }]}>Select Section(s)</Text>
                        <ScrollView>
                            {sections.map((section) => (
                                <TouchableOpacity
                                    key={section}
                                    style={[
                                        styles.modalOption,
                                        { borderBottomColor: theme.border },
                                        noticeForm.section.includes(section) && { backgroundColor: theme.accent + '10' }
                                    ]}
                                    onPress={() => handleSectionToggle(section)}
                                >
                                    <Text style={[
                                        styles.modalOptionText,
                                        { color: noticeForm.section.includes(section) ? theme.accent : theme.text }
                                    ]}>
                                        Section {section}
                                    </Text>
                                    {noticeForm.section.includes(section) && (
                                        <Ionicons name="checkmark" size={rf(2)} color={theme.accent} />
                                    )}
                                </TouchableOpacity>
                            ))}
                        </ScrollView>
                        <TouchableOpacity
                            style={[styles.modalButton, { backgroundColor: theme.accent }]}
                            onPress={() => setShowSectionModal(false)}
                        >
                            <Text style={styles.modalButtonText}>Done</Text>
                        </TouchableOpacity>
                    </View>
                </View>
            </Modal>
        </View>
    );
};

const styles = StyleSheet.create({
    header: { 
        paddingHorizontal: rw(4), 
        borderBottomWidth: 1,
        borderBottomColor: 'rgba(0,0,0,0.05)',
    },
    headerContent: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    headerLeft: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: rw(3),
    },
    iconContainer: {
        width: rw(12),
        height: rw(12),
        borderRadius: rw(3),
        justifyContent: 'center',
        alignItems: 'center',
    },
    headerTitle: {
        fontSize: rf(2.2),
        fontWeight: '700',
        marginBottom: rh(0.3),
    },
    container: {
        flex: 1,
    },
    centerContent: {
        justifyContent: 'center',
        alignItems: 'center',
        gap: rh(2),
    },
    loadingText: {
        fontSize: rf(1.6),
        fontWeight: '500',
    },
    content: {
        padding: rw(4),
    },
    inputContainer: {
        marginBottom: rh(2),
    },
    label: {
        fontSize: rf(1.4),
        fontWeight: '600',
        marginBottom: rh(0.8),
    },
    input: {
        borderWidth: 1,
        borderRadius: rw(2),
        paddingHorizontal: rw(3.5),
        paddingVertical: rh(1.3),
        fontSize: rf(1.4),
    },
    textArea: {
        borderWidth: 1,
        borderRadius: rw(2),
        paddingHorizontal: rw(3.5),
        paddingVertical: rh(1.3),
        fontSize: rf(1.4),
        minHeight: rh(15),
    },
    selector: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        borderWidth: 1,
        borderRadius: rw(2),
        paddingHorizontal: rw(3.5),
        paddingVertical: rh(1.3),
    },
    selectorText: {
        fontSize: rf(1.4),
        flex: 1,
    },
    labelRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: rh(0.8),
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
        paddingHorizontal: rw(3.5),
        paddingVertical: rh(1.3),
        gap: rw(2),
    },
    dateSelectorText: {
        fontSize: rf(1.4),
        flex: 1,
    },
    criticalityDisplay: {
        flexDirection: 'row',
        alignItems: 'center',
        flex: 1,
    },
    criticalityDot: {
        width: rw(2.5),
        height: rw(2.5),
        borderRadius: rw(1.25),
        marginRight: rw(2),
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
    submitButton: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: rh(1.6),
        borderRadius: rw(2.5),
        marginTop: rh(2),
        marginBottom: rh(2),
        gap: rw(2),
    },
    submitButtonText: {
        color: '#FFFFFF',
        fontSize: rf(1.5),
        fontWeight: '700',
    },
    errorText: {
        color: '#FF4444',
        fontSize: rf(1.2),
        marginTop: rh(0.5),
        marginLeft: rw(1),
    },
    modalOverlay: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: 'rgba(0, 0, 0, 0.5)',
    },
    modalBackdrop: {
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
    },
    modalContent: {
        width: rw(85),
        maxHeight: rh(70),
        borderRadius: rw(3),
        padding: rw(4),
    },
    modalTitle: {
        fontSize: rf(1.8),
        fontWeight: '700',
        marginBottom: rh(2),
    },
    modalOption: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingVertical: rh(1.5),
        borderBottomWidth: 1,
    },
    modalOptionText: {
        fontSize: rf(1.4),
        flex: 1,
    },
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
    criticalityOption: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: rw(2),
        flex: 1,
    },
    categoryModalOption: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingVertical: rh(1.5),
        paddingHorizontal: rw(2),
        borderBottomWidth: 1,
    },
    categoryOptionContent: {
        flex: 1,
    },
    categoryTextContainer: {
        flex: 1,
    },
    categoryDescription: {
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
    modalButton: {
        paddingVertical: rh(1.4),
        borderRadius: rw(2),
        alignItems: 'center',
        marginTop: rh(2),
    },
    modalButtonText: {
        color: '#FFFFFF',
        fontSize: rf(1.4),
        fontWeight: '700',
    },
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

export default LecturerDraftNoticeScreen;