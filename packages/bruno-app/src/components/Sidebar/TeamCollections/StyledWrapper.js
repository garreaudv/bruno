import styled from 'styled-components';

const StyledWrapper = styled.div`
  .team-collections {
    margin-bottom: 1rem;
    border-bottom: 1px solid ${(props) => props.theme?.collection?.item?.border || '#e0e0e0'};
  }

  .team-collections-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 0.5rem 0.75rem;
    background-color: ${(props) => props.theme?.sidebar?.bg || '#f5f5f5'};
    border-bottom: 1px solid ${(props) => props.theme?.collection?.item?.border || '#e0e0e0'};
    
    .refresh-btn {
      background: none;
      border: none;
      color: ${(props) => props.theme?.text?.muted || '#666'};
      cursor: pointer;
      padding: 0.25rem;
      border-radius: 4px;
      display: flex;
      align-items: center;
      
      &:hover {
        background-color: ${(props) => props.theme?.collection?.item?.hoverBg || '#e8e8e8'};
        color: ${(props) => props.theme?.text?.normal || '#333'};
      }
      
      &:disabled {
        opacity: 0.5;
        cursor: not-allowed;
      }
      
      .animate-spin {
        animation: spin 1s linear infinite;
      }
      
      @keyframes spin {
        from { transform: rotate(0deg); }
        to { transform: rotate(360deg); }
      }
    }
  }

  .team-collections-list {
    max-height: 200px;
    overflow-y: auto;
  }

  .team-collection-item {
    padding: 0.5rem 0.75rem;
    cursor: pointer;
    border-bottom: 1px solid ${(props) => props.theme?.collection?.item?.border || '#e0e0e0'};
    
    &:hover {
      background-color: ${(props) => props.theme?.collection?.item?.hoverBg || '#e8e8e8'};
    }
    
    &:last-child {
      border-bottom: none;
    }
    
    .collection-name {
      font-size: 0.875rem;
      color: ${(props) => props.theme?.text?.normal || '#333'};
      font-weight: 500;
    }
    
    .collection-meta {
      display: flex;
      gap: 0.5rem;
      margin-top: 0.25rem;
      font-size: 0.75rem;
      color: ${(props) => props.theme?.text?.muted || '#666'};
    }
  }
`;

export default StyledWrapper;
