import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Modal,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { launchCamera, launchImageLibrary } from 'react-native-image-picker';
import { createMedia } from '../api/mediaApi';

export default function MediaPicker({ matchId, ballId, onClose, visible = true, sport = 'cricket' }) {
  const [uploading, setUploading] = useState(false);

  const handleUpload = async (response) => {
    if (response.didCancel) return;
    if (response.errorCode) {
      Alert.alert('Error', response.errorMessage);
      return;
    }

    const asset = response.assets?.[0];
    if (!asset) return;

    setUploading(true);
    try {
      const file = {
        uri: asset.uri,
        type: asset.type || 'image/jpeg',
        name: asset.fileName || `media_${Date.now()}.jpg`,
      };

      // Ensure matchId is valid
      if (!matchId) {
        Alert.alert('Error', 'Missing Match ID');
        setUploading(false);
        return;
      }

      await createMedia(matchId, file);
      Alert.alert('Success', 'Media uploaded successfully!');
      onClose();
    } catch (error) {
      console.error('Upload failed:', error);
      Alert.alert('Error', 'Failed to upload media. Please try again.');
    } finally {
      setUploading(false);
    }
  };

  const openCamera = () => {
    launchCamera({ mediaType: 'photo', quality: 0.8 }, handleUpload);
  };

  const openGallery = () => {
    launchImageLibrary({ mediaType: 'photo', quality: 0.8 }, handleUpload);
  };

  if (!visible) return null;

  return (
    <Modal visible={true} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.overlay}>
        <View style={styles.content}>
          <Text style={styles.title}>Select Image Source</Text>
          
          <View style={styles.btnGroup}>
            <TouchableOpacity 
              style={styles.pickerBtn} 
              onPress={openCamera}
              disabled={uploading}
            >
              <Text style={styles.btnEmoji}>📷</Text>
              <Text style={styles.btnText}>Open Camera</Text>
            </TouchableOpacity>

            <TouchableOpacity 
              style={styles.pickerBtn} 
              onPress={openGallery}
              disabled={uploading}
            >
              <Text style={styles.btnEmoji}>🖼️</Text>
              <Text style={styles.btnText}>From Gallery</Text>
            </TouchableOpacity>
          </View>

          {uploading && (
            <View style={styles.loadingContainer}>
              <ActivityIndicator size="small" color="#dc2626" />
              <Text style={styles.loadingText}>Uploading...</Text>
            </View>
          )}

          <TouchableOpacity style={styles.cancelBtn} onPress={onClose} disabled={uploading}>
            <Text style={styles.cancelBtnText}>Cancel</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  content: {
    backgroundColor: 'white',
    width: '100%',
    maxWidth: 340,
    borderRadius: 20,
    padding: 24,
    alignItems: 'center',
  },
  title: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#1f2937',
    marginBottom: 24,
  },
  btnGroup: {
    width: '100%',
    gap: 12,
  },
  pickerBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
    borderWidth: 2,
    borderColor: '#f3f4f6',
    borderRadius: 12,
    gap: 12,
  },
  btnEmoji: {
    fontSize: 24,
  },
  btnText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#374151',
  },
  loadingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 16,
    gap: 8,
  },
  loadingText: {
    color: '#dc2626',
    fontWeight: '600',
  },
  cancelBtn: {
    marginTop: 24,
    padding: 8,
  },
  cancelBtnText: {
    color: '#9ca3af',
    fontWeight: '600',
  },
});
