import React, { useState, useEffect } from 'react';
import {
  Modal,
  View,
  Image,
  TouchableOpacity,
  Text,
  ActivityIndicator,
  StyleSheet,
  Dimensions,
} from 'react-native';
import Icon from 'react-native-vector-icons/Feather';

const { width, height } = Dimensions.get('window');

const MediaViewer = ({ isOpen, onClose, mediaData, initialIndex = 0 }) => {
  const [currentIndex, setCurrentIndex] = useState(initialIndex);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (isOpen) {
      setCurrentIndex(initialIndex);
      setLoading(true);
    }
  }, [isOpen, initialIndex]);

  if (!isOpen || !mediaData || mediaData.length === 0) return null;

  const currentMedia = mediaData[currentIndex];

  const handleNext = () => {
    setCurrentIndex((prev) => (prev === mediaData.length - 1 ? 0 : prev + 1));
    setLoading(true);
  };

  const handlePrev = () => {
    setCurrentIndex((prev) => (prev === 0 ? mediaData.length - 1 : prev - 1));
    setLoading(true);
  };

  const handleImageLoad = () => {
    setLoading(false);
  };

  return (
    <Modal
      visible={isOpen}
      transparent={true}
      animationType="fade"
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        {/* Close Button */}
        <TouchableOpacity style={styles.closeButton} onPress={onClose}>
          <Icon name="x" size={32} color="white" />
        </TouchableOpacity>

        {/* Main Content */}
        <View style={styles.contentContainer}>
          {/* Navigation Buttons */}
          {mediaData.length > 1 && (
            <>
              <TouchableOpacity style={styles.prevButton} onPress={handlePrev}>
                <Icon name="chevron-left" size={32} color="white" />
              </TouchableOpacity>
              <TouchableOpacity style={styles.nextButton} onPress={handleNext}>
                <Icon name="chevron-right" size={32} color="white" />
              </TouchableOpacity>
            </>
          )}

          {/* Media Display */}
          <View style={styles.imageContainer}>
            {loading && (
              <View style={styles.loaderContainer}>
                <ActivityIndicator size="large" color="#dc2626" />
              </View>
            )}
            <Image
              source={{ uri: currentMedia.url }}
              style={[styles.image, loading && styles.imageHidden]}
              resizeMode="contain"
              onLoad={handleImageLoad}
            />
          </View>

          {/* Counter */}
          {mediaData.length > 1 && (
            <View style={styles.counterContainer}>
              <Text style={styles.counterText}>
                {currentIndex + 1} / {mediaData.length}
              </Text>
            </View>
          )}
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.9)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  closeButton: {
    position: 'absolute',
    top: 40,
    right: 20,
    zIndex: 50,
    padding: 8,
  },
  contentContainer: {
    width: '100%',
    height: '100%',
    justifyContent: 'center',
    alignItems: 'center',
  },
  prevButton: {
    position: 'absolute',
    left: 16,
    zIndex: 10,
    backgroundColor: 'rgba(0,0,0,0.5)',
    borderRadius: 30,
    padding: 8,
  },
  nextButton: {
    position: 'absolute',
    right: 16,
    zIndex: 10,
    backgroundColor: 'rgba(0,0,0,0.5)',
    borderRadius: 30,
    padding: 8,
  },
  imageContainer: {
    width: width,
    height: height * 0.85,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loaderContainer: {
    position: 'absolute',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 5,
  },
  image: {
    width: '100%',
    height: '100%',
    borderRadius: 8,
  },
  imageHidden: {
    opacity: 0,
  },
  counterContainer: {
    position: 'absolute',
    bottom: 40,
    backgroundColor: 'rgba(0,0,0,0.5)',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
  },
  counterText: {
    color: 'white',
    fontSize: 14,
  },
});

export default MediaViewer;
